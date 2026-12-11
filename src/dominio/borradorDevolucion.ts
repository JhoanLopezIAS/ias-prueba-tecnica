import type { LineaPedido, Motivo, SolicitudDevolucion, TipoDocumento } from '../api/contrato'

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
