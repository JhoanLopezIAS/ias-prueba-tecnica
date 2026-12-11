import { http, HttpResponse, delay } from 'msw'
import type { LineaPedido, Orden, PedidoDetalle, PedidoResumen } from '../api/contrato'
import { ORDENES, TAMANO_MAXIMO_PAGINA } from '../api/contrato'
import { URL_BASE_API } from '../api/cliente'
import { validarSolicitud, type SolicitudPorValidar } from '../dominio/validacionDevolucion'
import {
  CAMPANA_SIMULADA,
  DOCUMENTOS_EJEMPLO,
  HOY_SIMULADO,
  LINEAS_EJEMPLO,
  documentoGenerado,
  generarPedidosC17,
  lineasGeneradas,
} from './datos'

const INACTIVIDAD_MAXIMA_MS = 10 * 60 * 1000
const DIAS_PARA_DEVOLVER = 8
const MS_POR_DIA = 86400000

export type Escenario = 'normal' | 'no-disponible'

interface EstadoSimulado {
  pedidos: PedidoResumen[]
  ordenados: Map<Orden, PedidoResumen[]>
  ultimaPeticionPorToken: Map<string, number>
  idempotencia: Map<string, { status: number; cuerpo: unknown }>
  escenario: Escenario
  latenciaMs: number
}

const estado: EstadoSimulado = {
  pedidos: [],
  ordenados: new Map(),
  ultimaPeticionPorToken: new Map(),
  idempotencia: new Map(),
  escenario: 'normal',
  latenciaMs: 0,
}

// Se ordena por una clave numérica precalculada: comparar números es varias veces más rápido que comparar textos.
const CLAVES_ORDEN: Record<Orden, { clave: (pedido: PedidoResumen) => number; signo: 1 | -1 }> = {
  registrado_en_desc: { clave: (p) => Date.parse(p.registrado_en), signo: -1 },
  registrado_en_asc: { clave: (p) => Date.parse(p.registrado_en), signo: 1 },
  valor_a_pagar_desc: { clave: (p) => p.valor_a_pagar, signo: -1 },
  valor_a_pagar_asc: { clave: (p) => p.valor_a_pagar, signo: 1 },
}

function compararId(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

function ordenar(pedidos: PedidoResumen[], orden: Orden): PedidoResumen[] {
  const { clave, signo } = CLAVES_ORDEN[orden]
  const conClave = pedidos.map((pedido) => ({ pedido, valor: clave(pedido) }))
  conClave.sort((a, b) => signo * (a.valor - b.valor) || compararId(a.pedido.id, b.pedido.id))
  return conClave.map((entrada) => entrada.pedido)
}

export function reiniciarApiSimulada(opciones: { pedidos?: PedidoResumen[]; latenciaMs?: number } = {}): void {
  estado.pedidos = opciones.pedidos ?? generarPedidosC17()
  estado.ordenados = new Map()
  estado.ultimaPeticionPorToken = new Map()
  estado.idempotencia = new Map()
  estado.escenario = 'normal'
  estado.latenciaMs = opciones.latenciaMs ?? 0
}

export function usarEscenario(escenario: Escenario): void {
  estado.escenario = escenario
}

export function vencerSesiones(): void {
  for (const token of estado.ultimaPeticionPorToken.keys()) estado.ultimaPeticionPorToken.set(token, 0)
}

function pedidosOrdenados(orden: Orden): PedidoResumen[] {
  if (estado.pedidos.length === 0) reiniciarApiSimulada()
  let lista = estado.ordenados.get(orden)
  if (!lista) {
    lista = ordenar(estado.pedidos, orden)
    estado.ordenados.set(orden, lista)
  }
  return lista
}

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

// Los nombres se repiten mucho: normalizar cada texto distinto una sola vez evita recorrer 50.000 veces normalize().
const textosNormalizados = new Map<string, string>()

function normalizarConMemoria(texto: string): string {
  let normalizado = textosNormalizados.get(texto)
  if (normalizado === undefined) {
    normalizado = normalizar(texto)
    textosNormalizados.set(texto, normalizado)
  }
  return normalizado
}

function coincide(pedido: PedidoResumen, q: string): boolean {
  return pedido.asesora.toLowerCase().startsWith(q) || normalizarConMemoria(pedido.nombre_asesora).includes(q)
}

function codificarCursor(posicion: number): string {
  return btoa(`pos:${posicion}`)
}

function decodificarCursor(cursor: string): number {
  if (cursor === '') return 0
  const posicion = Number.parseInt(atob(cursor).replace('pos:', ''), 10)
  return Number.isNaN(posicion) ? 0 : posicion
}

function sesionValida(request: Request): boolean {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  if (token === '') return false
  const ultima = estado.ultimaPeticionPorToken.get(token)
  const ahora = Date.now()
  if (ultima !== undefined && ahora - ultima > INACTIVIDAD_MAXIMA_MS) return false
  estado.ultimaPeticionPorToken.set(token, ahora)
  return true
}

const SIN_CACHE = { 'Cache-Control': 'no-store' }

function responder(cuerpo: unknown, status = 200): Response {
  return HttpResponse.json(cuerpo as Record<string, unknown>, { status, headers: SIN_CACHE })
}

async function verificarAcceso(request: Request): Promise<Response | null> {
  if (estado.latenciaMs > 0) await delay(estado.latenciaMs)
  if (estado.escenario === 'no-disponible') {
    return HttpResponse.json({ codigo: 'NO_DISPONIBLE' }, { status: 503, headers: { 'Retry-After': '5' } })
  }
  if (!sesionValida(request)) return responder({ codigo: 'SESION_VENCIDA' }, 401)
  return null
}

function buscarPedido(id: string): PedidoResumen | undefined {
  return pedidosOrdenados('registrado_en_desc').find((pedido) => pedido.id === id)
}

function lineasDe(pedido: PedidoResumen): LineaPedido[] {
  return LINEAS_EJEMPLO[pedido.id] ?? lineasGeneradas()
}

function documentoDe(asesora: string) {
  return DOCUMENTOS_EJEMPLO[asesora] ?? documentoGenerado(asesora)
}

function puedeDevolverse(pedido: PedidoResumen): boolean {
  if (pedido.estado !== 'ENTREGADO' || pedido.fecha_entrega === null) return false
  const dias = (Date.parse(HOY_SIMULADO) - Date.parse(pedido.fecha_entrega)) / MS_POR_DIA
  return dias <= DIAS_PARA_DEVOLVER
}

function radicar(pedido: PedidoResumen, recibida: SolicitudPorValidar): { status: number; cuerpo: unknown } {
  const lineas = lineasDe(pedido)
  const validacion = validarSolicitud(recibida, lineas)
  if (!validacion.valida) return { status: 400, cuerpo: { errores: validacion.errores } }
  const { solicitud } = validacion
  if (!puedeDevolverse(pedido)) return { status: 409, cuerpo: { codigo: 'NO_DEVOLVIBLE' } }
  const titular = documentoDe(pedido.asesora)
  const { abono } = solicitud
  if (titular.tipo !== abono.tipo_documento || titular.numero !== abono.numero_documento) {
    return { status: 422, cuerpo: { codigo: 'TITULAR_NO_COINCIDE' } }
  }
  const valor = solicitud.lineas.reduce(
    (suma, linea) => suma + (lineas.find((l) => l.producto === linea.producto)?.precio_catalogo ?? 0) * linea.cantidad,
    0,
  )
  const id = `DV-${88121 + estado.idempotencia.size}`
  return { status: 201, cuerpo: { id, estado: 'RADICADA', valor_estimado: valor } }
}

export const manejadores = [
  http.get(`${URL_BASE_API}/pedidos`, async ({ request }) => {
    const bloqueo = await verificarAcceso(request)
    if (bloqueo) return bloqueo
    const url = new URL(request.url)
    const ordenPedido = url.searchParams.get('orden') ?? 'registrado_en_desc'
    const orden = ORDENES.find((o) => o === ordenPedido) ?? 'registrado_en_desc'
    const tamano = Math.min(Math.max(Number.parseInt(url.searchParams.get('tamano') ?? '', 10) || TAMANO_MAXIMO_PAGINA, 1), TAMANO_MAXIMO_PAGINA)
    const q = normalizar((url.searchParams.get('q') ?? '').trim())
    const deLaCampana = url.searchParams.get('campana') === CAMPANA_SIMULADA ? pedidosOrdenados(orden) : []
    const filtrados = q === '' ? deLaCampana : deLaCampana.filter((p) => coincide(p, q))
    const desde = decodificarCursor(url.searchParams.get('cursor') ?? '')
    const hasta = desde + tamano
    return responder({
      items: filtrados.slice(desde, hasta),
      total: filtrados.length,
      siguiente_cursor: hasta < filtrados.length ? codificarCursor(hasta) : null,
    })
  }),

  http.get(`${URL_BASE_API}/pedidos/:id`, async ({ request, params }) => {
    const bloqueo = await verificarAcceso(request)
    if (bloqueo) return bloqueo
    const pedido = buscarPedido(String(params.id))
    if (!pedido) return responder({}, 404)
    const numero = documentoDe(pedido.asesora).numero
    const detalle: PedidoDetalle = { ...pedido, documento_asesora: `XXXX${numero.slice(-4)}`, lineas: lineasDe(pedido) }
    return responder(detalle)
  }),

  http.post(`${URL_BASE_API}/pedidos/:id/devoluciones`, async ({ request, params }) => {
    const bloqueo = await verificarAcceso(request)
    if (bloqueo) return bloqueo
    const clave = request.headers.get('Idempotency-Key') ?? ''
    if (clave === '') return responder({ errores: [{ campo: 'Idempotency-Key', mensaje: 'Obligatoria' }] }, 400)
    const previa = estado.idempotencia.get(clave)
    if (previa) return responder(previa.cuerpo, previa.status)
    const pedido = buscarPedido(String(params.id))
    if (!pedido) return responder({}, 404)
    const resultado = radicar(pedido, (await request.json()) as SolicitudPorValidar)
    estado.idempotencia.set(clave, resultado)
    return responder(resultado.cuerpo, resultado.status)
  }),
]
