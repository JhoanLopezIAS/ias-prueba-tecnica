import { useQuery } from '@tanstack/react-query'
import { obtenerPedido } from '../api/pedidos'
import { useToken } from '../sesion/ProveedorSesion'

export const CLAVE_PEDIDO = 'pedido'

export function usePedido(pedidoId: string) {
  const token = useToken()
  return useQuery({
    queryKey: [CLAVE_PEDIDO, pedidoId],
    queryFn: ({ signal }) => obtenerPedido(token, pedidoId, signal),
    enabled: token !== '',
    staleTime: 0,
  })
}
