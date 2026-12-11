import type { Banco, LineaPedido, Motivo, TipoCuenta, TipoDocumento } from '../api/contrato'
import type { SolicitudPorValidar } from './validacionDevolucion'

export interface BorradorLinea {
  seleccionada: boolean
  cantidad: string
  motivo: Motivo | ''
}

export interface BorradorDevolucion {
  lineas: Record<string, BorradorLinea>
  tipo_documento: TipoDocumento
  numero_documento: string
  banco: Banco | ''
  tipo_cuenta: TipoCuenta | ''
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

export function construirSolicitud(borrador: BorradorDevolucion): SolicitudPorValidar {
  const lineas = Object.entries(borrador.lineas)
    .filter(([, linea]) => linea.seleccionada)
    .map(([producto, linea]) => ({ producto, cantidad: Number(linea.cantidad), motivo: linea.motivo }))
  const observacion = borrador.observacion.trim()
  return {
    lineas,
    abono: {
      tipo_documento: borrador.tipo_documento,
      numero_documento: soloDigitos(borrador.numero_documento),
      banco: borrador.banco,
      tipo_cuenta: borrador.tipo_cuenta,
      numero_cuenta: soloDigitos(borrador.numero_cuenta),
    },
    ...(observacion === '' ? {} : { observacion }),
  }
}
