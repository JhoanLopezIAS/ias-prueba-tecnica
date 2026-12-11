import { useInfiniteQuery } from '@tanstack/react-query'
import { listarPedidos, type FiltroPedidos } from '../api/pedidos'
import { useToken } from '../sesion/ProveedorSesion'

export const CLAVE_PEDIDOS = 'pedidos'

export function usePedidos(filtro: FiltroPedidos) {
  const token = useToken()
  return useInfiniteQuery({
    queryKey: [CLAVE_PEDIDOS, filtro],
    queryFn: ({ pageParam, signal }) => listarPedidos(token, filtro, pageParam, signal),
    initialPageParam: '',
    getNextPageParam: (ultima) => ultima.siguiente_cursor ?? undefined,
    enabled: token !== '',
    staleTime: 60_000,
    gcTime: 5 * 60_000,
  })
}
