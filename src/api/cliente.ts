import type { CodigoError, ErrorDeCampo } from './contrato'
import { CODIGOS_ERROR } from './contrato'

export const URL_BASE_API = '/api/v1'

export class ErrorApi extends Error {
  readonly status: number
  readonly codigo: CodigoError | null
  readonly errores: ErrorDeCampo[]
  readonly reintentarEnSegundos: number | null

  constructor(status: number, cuerpo: unknown, reintentarEnSegundos: number | null) {
    super(`HTTP ${status}`)
    this.status = status
    this.codigo = leerCodigo(cuerpo)
    this.errores = leerErrores(cuerpo)
    this.reintentarEnSegundos = reintentarEnSegundos
  }
}

function leerCodigo(cuerpo: unknown): CodigoError | null {
  const codigo = (cuerpo as { codigo?: unknown } | null)?.codigo
  return CODIGOS_ERROR.find((conocido) => conocido === codigo) ?? null
}

function leerErrores(cuerpo: unknown): ErrorDeCampo[] {
  const errores = (cuerpo as { errores?: unknown } | null)?.errores
  return Array.isArray(errores) ? (errores as ErrorDeCampo[]) : []
}

function leerRetryAfter(respuesta: Response): number | null {
  const valor = respuesta.headers.get('Retry-After')
  if (valor === null) return null
  const segundos = Number.parseInt(valor, 10)
  return Number.isNaN(segundos) ? null : segundos
}

export interface OpcionesPeticion {
  token: string
  metodo?: 'GET' | 'POST'
  cuerpo?: unknown
  cabeceras?: Record<string, string>
  signal?: AbortSignal
}

export async function pedirApi<T>(ruta: string, opciones: OpcionesPeticion): Promise<T> {
  const respuesta = await fetch(`${URL_BASE_API}${ruta}`, {
    method: opciones.metodo ?? 'GET',
    signal: opciones.signal,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${opciones.token}`,
      Accept: 'application/json',
      ...(opciones.cuerpo === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...opciones.cabeceras,
    },
    body: opciones.cuerpo === undefined ? undefined : JSON.stringify(opciones.cuerpo),
  })
  const cuerpo: unknown = await respuesta.json().catch(() => null)
  if (!respuesta.ok) throw new ErrorApi(respuesta.status, cuerpo, leerRetryAfter(respuesta))
  return cuerpo as T
}

export function esSesionVencida(error: unknown): boolean {
  return error instanceof ErrorApi && error.status === 401
}
