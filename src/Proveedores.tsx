import { useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ErrorApi } from './api/cliente'
import { ProveedorSesion } from './sesion/ProveedorSesion'

const MAXIMO_REINTENTOS = 2
const ESPERA_REINTENTO_MS = 1000

function debeReintentar(intentos: number, error: unknown): boolean {
  const esTemporal = error instanceof ErrorApi ? error.status >= 500 : true
  return esTemporal && intentos < MAXIMO_REINTENTOS
}

function esperaReintento(intento: number, error: unknown): number {
  if (error instanceof ErrorApi && error.reintentarEnSegundos !== null) return error.reintentarEnSegundos * 1000
  return ESPERA_REINTENTO_MS * 2 ** intento
}

export function crearClienteConsultas(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: debeReintentar, retryDelay: esperaReintento, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  })
}

interface Props {
  children: ReactNode
  cliente?: QueryClient
  inactividadMs?: number
}

export function Proveedores({ children, cliente, inactividadMs }: Readonly<Props>) {
  const [clientePorDefecto] = useState(crearClienteConsultas)
  return (
    <QueryClientProvider client={cliente ?? clientePorDefecto}>
      <ProveedorSesion inactividadMs={inactividadMs}>{children}</ProveedorSesion>
    </QueryClientProvider>
  )
}
