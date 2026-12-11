import type { ErrorDeCampo } from '../api/contrato'

interface ConLineas {
  lineas: { producto: string }[]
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

export function esCampoDelFormulario(campo: string): boolean {
  return CAMPO_DE_LINEA.test(campo) || campo in CAMPOS_ABONO
}

// Traduce la ruta del campo que usa el contrato («lineas[0].cantidad») al id del control en pantalla.
function idDeCampo(campo: string, solicitud: ConLineas): string | null {
  const deLinea = CAMPO_DE_LINEA.exec(campo)
  if (!deLinea) return CAMPOS_ABONO[campo] ?? null
  const producto = solicitud.lineas[Number(deLinea[1])]?.producto ?? ''
  if (deLinea[2] === 'cantidad') return ID_CAMPO.cantidad(producto)
  if (deLinea[2] === 'motivo') return ID_CAMPO.motivo(producto)
  return ID_CAMPO.linea(producto)
}

export function erroresPorControl(errores: ErrorDeCampo[], solicitud: ConLineas): Record<string, string> {
  const conControl = errores.flatMap((error) => {
    const id = idDeCampo(error.campo, solicitud)
    return id === null ? [] : [[id, error.mensaje] as const]
  })
  return Object.fromEntries(conControl)
}
