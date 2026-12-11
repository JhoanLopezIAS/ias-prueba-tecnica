import { pedirApi } from './cliente'
import { CONFIGURACION } from '../configuracion'
import type {
  DevolucionRadicada,
  Orden,
  PaginaPedidos,
  PedidoDetalle,
  SolicitudDevolucion,
} from './contrato'
import { TAMANO_MAXIMO_PAGINA } from './contrato'

export interface FiltroPedidos {
  q: string
  orden: Orden
}

export function listarPedidos(
  token: string,
  filtro: FiltroPedidos,
  cursor: string,
  signal?: AbortSignal,
): Promise<PaginaPedidos> {
  const parametros = new URLSearchParams({
    campana: CONFIGURACION.campana,
    q: filtro.q,
    orden: filtro.orden,
    cursor,
    tamano: String(TAMANO_MAXIMO_PAGINA),
  })
  return pedirApi<PaginaPedidos>(`/pedidos?${parametros.toString()}`, { token, signal })
}

export function obtenerPedido(token: string, id: string, signal?: AbortSignal): Promise<PedidoDetalle> {
  return pedirApi<PedidoDetalle>(`/pedidos/${encodeURIComponent(id)}`, { token, signal })
}

export function crearDevolucion(
  token: string,
  pedidoId: string,
  solicitud: SolicitudDevolucion,
  claveIdempotencia: string,
): Promise<DevolucionRadicada> {
  return pedirApi<DevolucionRadicada>(`/pedidos/${encodeURIComponent(pedidoId)}/devoluciones`, {
    token,
    metodo: 'POST',
    cuerpo: solicitud,
    cabeceras: { 'Idempotency-Key': claveIdempotencia },
  })
}
