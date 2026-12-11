import type { ErrorDeCampo, LineaPedido, Motivo, SolicitudDevolucion, TipoDocumento } from '../api/contrato'

export interface BorradorLinea {
  seleccionada: boolean
  cantidad: string
  motivo: Motivo | ''
}

export interface BorradorDevolucion {
  lineas: Record<string, BorradorLinea>
  tipo_documento: TipoDocumento
  numero_documento: string
  banco: string
  tipo_cuenta: string
  numero_cuenta: string
  observacion: string
}

export function borradorVacio(lineasPedido: LineaPedido[]): BorradorDevolucion {
  const lineas = Object.fromEntries(
    lineasPedido
      .filter((linea) => linea.devolvible)
      .map((linea) => [linea.producto, { seleccionada: false, cantidad: '1', motivo: '' as const }]),
  )
  return { lineas, tipo_documento: 'CC', numero_documento: '', banco: '', tipo_cuenta: '', numero_cuenta: '', observacion: '' }
}

function soloDigitos(valor: string): string {
  return valor.replaceAll(/\D/g, '')
}

export function construirSolicitud(borrador: BorradorDevolucion): SolicitudDevolucion {
  const lineas = Object.entries(borrador.lineas)
    .filter(([, linea]) => linea.seleccionada)
    .map(([producto, linea]) => ({ producto, cantidad: Number(linea.cantidad), motivo: linea.motivo as Motivo }))
  const observacion = borrador.observacion.trim()
  return {
    lineas,
    abono: {
      tipo_documento: borrador.tipo_documento,
      numero_documento: soloDigitos(borrador.numero_documento),
      banco: borrador.banco as SolicitudDevolucion['abono']['banco'],
      tipo_cuenta: borrador.tipo_cuenta as SolicitudDevolucion['abono']['tipo_cuenta'],
      numero_cuenta: soloDigitos(borrador.numero_cuenta),
    },
    ...(observacion === '' ? {} : { observacion }),
  }
}

export const ID_CAMPO = {
  lineas: 'dev-lineas',
  linea: (producto: string) => `dev-linea-${producto}`,
  cantidad: (producto: string) => `dev-cantidad-${producto}`,
  motivo: (producto: string) => `dev-motivo-${producto}`,
  tipo_documento: 'dev-tipo-documento',
  numero_documento: 'dev-numero-documento',
  banco: 'dev-banco',
  tipo_cuenta: 'dev-tipo-cuenta',
  numero_cuenta: 'dev-numero-cuenta',
  observacion: 'dev-observacion',
} as const

const CAMPOS_ABONO: Record<string, string> = {
  'abono.tipo_documento': ID_CAMPO.tipo_documento,
  'abono.numero_documento': ID_CAMPO.numero_documento,
  'abono.banco': ID_CAMPO.banco,
  'abono.tipo_cuenta': ID_CAMPO.tipo_cuenta,
  'abono.numero_cuenta': ID_CAMPO.numero_cuenta,
  observacion: ID_CAMPO.observacion,
  lineas: ID_CAMPO.lineas,
}

const CAMPO_DE_LINEA = /^lineas\[(\d+)\]\.(cantidad|motivo|producto)$/

// Traduce la ruta del campo que usa el contrato («lineas[0].cantidad») al id del control en pantalla.
export function idDeCampo(campo: string, solicitud: SolicitudDevolucion): string {
  const deLinea = CAMPO_DE_LINEA.exec(campo)
  if (!deLinea) return CAMPOS_ABONO[campo] ?? ID_CAMPO.lineas
  const producto = solicitud.lineas[Number(deLinea[1])]?.producto ?? ''
  if (deLinea[2] === 'cantidad') return ID_CAMPO.cantidad(producto)
  if (deLinea[2] === 'motivo') return ID_CAMPO.motivo(producto)
  return ID_CAMPO.linea(producto)
}

export function erroresPorControl(errores: ErrorDeCampo[], solicitud: SolicitudDevolucion): Record<string, string> {
  return Object.fromEntries(errores.map((error) => [idDeCampo(error.campo, solicitud), error.mensaje]))
}
