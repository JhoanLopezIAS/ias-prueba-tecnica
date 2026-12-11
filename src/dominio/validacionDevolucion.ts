import type { Banco, ErrorDeCampo, LineaPedido, Motivo, SolicitudDevolucion, TipoCuenta, TipoDocumento } from '../api/contrato'
import { BANCOS, MOTIVOS, TIPOS_CUENTA, TIPOS_DOCUMENTO } from '../api/contrato'

const MAXIMO_LINEAS_DEVOLUCION = 10
export const MAXIMO_OBSERVACION = 300

const DIGITOS_DOCUMENTO = { CC: { min: 6, max: 10 }, CE: { min: 6, max: 12 } } as const
const DIGITOS_CUENTA = { min: 6, max: 17 }

const MENSAJES_VALIDACION = {
  sinLineas: 'Elija al menos un producto para devolver.',
  demasiadasLineas: `Puede devolver hasta ${MAXIMO_LINEAS_DEVOLUCION} productos por solicitud.`,
  noDevolvible: 'Este producto no se puede devolver.',
  cantidad: (maximo: number) => `Escriba una cantidad entre 1 y ${maximo}.`,
  motivo: 'Elija el motivo de la devolución.',
  tipoDocumento: 'Elija el tipo de documento.',
  documento: (min: number, max: number) => `Escriba el documento con ${min} a ${max} dígitos, sin puntos ni espacios.`,
  banco: 'Elija el banco.',
  tipoCuenta: 'Elija el tipo de cuenta.',
  cuenta: `Escriba el número de cuenta con ${DIGITOS_CUENTA.min} a ${DIGITOS_CUENTA.max} dígitos, sin guiones ni espacios.`,
  observacion: `La observación admite hasta ${MAXIMO_OBSERVACION} caracteres.`,
} as const

function tieneDigitos(valor: string, min: number, max: number): boolean {
  return new RegExp(`^\\d{${min},${max}}$`).test(valor)
}

function incluido<T extends string>(opciones: readonly T[], valor: string): boolean {
  return (opciones as readonly string[]).includes(valor)
}

function validarLineas(solicitud: SolicitudPorValidar, lineasPedido: LineaPedido[]): ErrorDeCampo[] {
  if (solicitud.lineas.length === 0) return [{ campo: 'lineas', mensaje: MENSAJES_VALIDACION.sinLineas }]
  if (solicitud.lineas.length > MAXIMO_LINEAS_DEVOLUCION) {
    return [{ campo: 'lineas', mensaje: MENSAJES_VALIDACION.demasiadasLineas }]
  }
  return solicitud.lineas.flatMap((linea, indice) => {
    const delPedido = lineasPedido.find((l) => l.producto === linea.producto)
    const prefijo = `lineas[${indice}]`
    if (!delPedido?.devolvible) return [{ campo: `${prefijo}.producto`, mensaje: MENSAJES_VALIDACION.noDevolvible }]
    const errores: ErrorDeCampo[] = []
    if (!Number.isInteger(linea.cantidad) || linea.cantidad < 1 || linea.cantidad > delPedido.cantidad) {
      errores.push({ campo: `${prefijo}.cantidad`, mensaje: MENSAJES_VALIDACION.cantidad(delPedido.cantidad) })
    }
    if (!incluido(MOTIVOS, linea.motivo)) errores.push({ campo: `${prefijo}.motivo`, mensaje: MENSAJES_VALIDACION.motivo })
    return errores
  })
}

function validarAbono(solicitud: SolicitudPorValidar): ErrorDeCampo[] {
  const { abono } = solicitud
  const errores: ErrorDeCampo[] = []
  if (incluido(TIPOS_DOCUMENTO, abono.tipo_documento)) {
    const { min, max } = DIGITOS_DOCUMENTO[abono.tipo_documento]
    if (!tieneDigitos(abono.numero_documento, min, max)) {
      errores.push({ campo: 'abono.numero_documento', mensaje: MENSAJES_VALIDACION.documento(min, max) })
    }
  } else {
    errores.push({ campo: 'abono.tipo_documento', mensaje: MENSAJES_VALIDACION.tipoDocumento })
  }
  if (!incluido(BANCOS, abono.banco)) errores.push({ campo: 'abono.banco', mensaje: MENSAJES_VALIDACION.banco })
  if (!incluido(TIPOS_CUENTA, abono.tipo_cuenta)) {
    errores.push({ campo: 'abono.tipo_cuenta', mensaje: MENSAJES_VALIDACION.tipoCuenta })
  }
  if (!tieneDigitos(abono.numero_cuenta, DIGITOS_CUENTA.min, DIGITOS_CUENTA.max)) {
    errores.push({ campo: 'abono.numero_cuenta', mensaje: MENSAJES_VALIDACION.cuenta })
  }
  return errores
}

export interface SolicitudPorValidar {
  lineas: { producto: string; cantidad: number; motivo: Motivo | '' }[]
  abono: {
    tipo_documento: TipoDocumento
    numero_documento: string
    banco: Banco | ''
    tipo_cuenta: TipoCuenta | ''
    numero_cuenta: string
  }
  observacion?: string
}

export type ResultadoValidacion =
  | { valida: true; solicitud: SolicitudDevolucion }
  | { valida: false; errores: ErrorDeCampo[] }

function estaCompleta(solicitud: SolicitudPorValidar): solicitud is SolicitudDevolucion {
  const { banco, tipo_cuenta } = solicitud.abono
  return banco !== '' && tipo_cuenta !== '' && solicitud.lineas.every((linea) => linea.motivo !== '')
}

export function validarSolicitud(solicitud: SolicitudPorValidar, lineasPedido: LineaPedido[]): ResultadoValidacion {
  const errores = erroresDeFormato(solicitud, lineasPedido)
  if (errores.length === 0 && estaCompleta(solicitud)) return { valida: true, solicitud }
  return { valida: false, errores }
}

function erroresDeFormato(solicitud: SolicitudPorValidar, lineasPedido: LineaPedido[]): ErrorDeCampo[] {
  const errores = [...validarLineas(solicitud, lineasPedido), ...validarAbono(solicitud)]
  if ((solicitud.observacion ?? '').length > MAXIMO_OBSERVACION) {
    errores.push({ campo: 'observacion', mensaje: MENSAJES_VALIDACION.observacion })
  }
  return errores
}

