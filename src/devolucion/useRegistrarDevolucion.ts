import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { crearDevolucion } from '../api/pedidos'
import type { SolicitudDevolucion } from '../api/contrato'
import { ErrorApi } from '../api/cliente'
import { useToken } from '../sesion/ProveedorSesion'

// Una respuesta 4xx de negocio es definitiva para esa clave: la corrección necesita una clave nueva.
function esRespuestaDefinitiva(error: unknown): boolean {
  return error instanceof ErrorApi && [400, 404, 409, 422].includes(error.status)
}

export function useRegistrarDevolucion(pedidoId: string) {
  const token = useToken()
  const [clave, setClave] = useState(() => crypto.randomUUID())
  return useMutation({
    mutationFn: (solicitud: SolicitudDevolucion) => crearDevolucion(token, pedidoId, solicitud, clave),
    onError: (error) => {
      if (esRespuestaDefinitiva(error)) setClave(crypto.randomUUID())
    },
  })
}
