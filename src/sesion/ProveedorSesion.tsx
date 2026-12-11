import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { esSesionVencida } from '../api/cliente'

export interface Sesion {
  agente: string | null
  token: string | null
  vencida: boolean
  generacion: number
  ingresar: (agente: string) => void
  cerrar: () => void
}

const ContextoSesion = createContext<Sesion | null>(null)

function crearTokenSimulado(agente: string): string {
  return `sim.${agente}.${crypto.randomUUID()}`
}

function escucharSesionVencida(cliente: QueryClient, alVencer: () => void): () => void {
  const revisar = (evento: { type: string; action?: { type: string; error?: unknown } }) => {
    if (evento.type === 'updated' && evento.action?.type === 'error' && esSesionVencida(evento.action.error)) alVencer()
  }
  const quitarConsultas = cliente.getQueryCache().subscribe(revisar)
  const quitarMutaciones = cliente.getMutationCache().subscribe(revisar)
  return () => {
    quitarConsultas()
    quitarMutaciones()
  }
}

export function ProveedorSesion({ children }: Readonly<{ children: ReactNode }>) {
  const cliente = useQueryClient()
  const [agente, setAgente] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [generacion, setGeneracion] = useState(0)

  const descartarTodo = useCallback(() => {
    cliente.clear()
    setGeneracion((g) => g + 1)
  }, [cliente])

  useEffect(() => escucharSesionVencida(cliente, () => setToken(null)), [cliente])

  const ingresar = useCallback(
    (nuevoAgente: string) => {
      if (agente !== null && agente !== nuevoAgente) descartarTodo()
      setAgente(nuevoAgente)
      setToken(crearTokenSimulado(nuevoAgente))
      void cliente.refetchQueries({ predicate: (consulta) => consulta.state.status === 'error' })
    },
    [agente, cliente, descartarTodo],
  )

  const cerrar = useCallback(() => {
    descartarTodo()
    setAgente(null)
    setToken(null)
  }, [descartarTodo])

  const valor = useMemo<Sesion>(
    () => ({ agente, token, vencida: agente !== null && token === null, generacion, ingresar, cerrar }),
    [agente, token, generacion, ingresar, cerrar],
  )
  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>
}

export function useSesion(): Sesion {
  const sesion = useContext(ContextoSesion)
  if (!sesion) throw new Error('useSesion necesita ProveedorSesion')
  return sesion
}

export function useToken(): string {
  return useSesion().token ?? ''
}
