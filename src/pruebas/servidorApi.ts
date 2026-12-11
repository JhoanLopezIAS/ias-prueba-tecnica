import { setupServer } from 'msw/node'
import { manejadores } from '../mocks/apiSimulada'

export const servidorApi = setupServer(...manejadores)
