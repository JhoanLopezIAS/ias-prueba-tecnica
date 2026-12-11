import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { servidorApi } from './servidorApi'
import { reiniciarApiSimulada } from '../mocks/apiSimulada'
import { PEDIDOS_EJEMPLO } from '../mocks/datos'

const ALTO_VISIBLE_PX = 600

Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => ALTO_VISIBLE_PX })
Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 1300 })

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(() => servidorApi.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => reiniciarApiSimulada({ pedidos: PEDIDOS_EJEMPLO }))
afterEach(() => {
  cleanup()
  servidorApi.resetHandlers()
})
afterAll(() => servidorApi.close())
