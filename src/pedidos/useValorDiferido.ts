import { useEffect, useState } from 'react'

export const ESPERA_BUSQUEDA_MS = 300

export function useValorDiferido<T>(valor: T, esperaMs = ESPERA_BUSQUEDA_MS): T {
  const [diferido, setDiferido] = useState(valor)
  useEffect(() => {
    const temporizador = setTimeout(() => setDiferido(valor), esperaMs)
    return () => clearTimeout(temporizador)
  }, [valor, esperaMs])
  return diferido
}
