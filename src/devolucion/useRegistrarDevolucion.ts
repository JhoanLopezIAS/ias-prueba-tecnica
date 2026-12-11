import { useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import { crearDevolucion } from '../api/pedidos'
import type { SolicitudDevolucion } from '../api/contrato'
import { ErrorApi } from '../api/cliente'
import { useToken } from '../sesion/ProveedorSesion'

interface Envio {
  clave: string
  cuerpo: string
}

// Una respuesta 4xx de negocio es definitiva para esa clave: la corrección necesita una clave nueva.
function esRespuestaDefinitiva(error: unknown): boolean {
  return error instanceof ErrorApi && [400, 404, 409, 422].includes(error.status)
}

// La misma clave solo se reusa para reenviar exactamente el mismo cuerpo; si la agente cambió algo, es otra solicitud.
function claveParaEnviar(anterior: Envio | null, cuerpo: string): Envio {
  if (anterior?.cuerpo === cuerpo) return anterior
  return { clave: crypto.randomUUID(), cuerpo }
}

export function useRegistrarDevolucion(pedidoId: string) {
  const token = useToken()
  const ultimoEnvio = useRef<Envio | null>(null)
  return useMutation({
    mutationFn: (solicitud: SolicitudDevolucion) => {
      const envio = claveParaEnviar(ultimoEnvio.current, JSON.stringify(solicitud))
      ultimoEnvio.current = envio
      return crearDevolucion(token, pedidoId, solicitud, envio.clave)
    },
    onError: (error) => {
      if (esRespuestaDefinitiva(error)) ultimoEnvio.current = null
    },
  })
}
