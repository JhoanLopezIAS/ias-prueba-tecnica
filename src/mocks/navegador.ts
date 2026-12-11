import { setupWorker } from 'msw/browser'
import { manejadores, reiniciarApiSimulada, usarEscenario } from './apiSimulada'

const LATENCIA_SIMULADA_MS = 250

export async function iniciarApiSimulada(): Promise<void> {
  reiniciarApiSimulada({ latenciaMs: LATENCIA_SIMULADA_MS })
  if (new URLSearchParams(globalThis.location.search).get('escenario') === 'no-disponible') {
    usarEscenario('no-disponible')
  }
  await setupWorker(...manejadores).start({ onUnhandledFrame: 'bypass', quiet: true })
}
