import { screen, within } from '@testing-library/react'
import { http, delay } from 'msw'
import { renderizar, ingresarComo } from '../pruebas/renderizar'
import { servidorApi } from '../pruebas/servidorApi'

// Reproduce el 17 de noviembre: la respuesta de «AS-5» (lenta) llega después de la de «AS-50211».
describe('Búsquedas concurrentes', () => {
  it('una respuesta vieja que llega tarde no reemplaza la lista de la búsqueda actual', async () => {
    servidorApi.use(
      http.get('/api/v1/pedidos', async ({ request }) => {
        if (new URL(request.url).searchParams.get('q') === 'AS-5') await delay(800)
      }),
    )
    const { usuario } = renderizar()
    await ingresarComo(usuario)
    await screen.findByText('6 pedidos')

    await usuario.type(screen.getByRole('searchbox'), 'AS-5')
    await new Promise((r) => setTimeout(r, 350))
    await usuario.type(screen.getByRole('searchbox'), '0211')

    expect(await screen.findByText('2 pedidos para «AS-50211»')).toBeInTheDocument()
    await new Promise((r) => setTimeout(r, 900))

    expect(screen.getByText('2 pedidos para «AS-50211»')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).queryByText('P-1709377')).not.toBeInTheDocument()
  })

  it('espera a que la agente deje de escribir antes de consultar', async () => {
    const consultas: string[] = []
    servidorApi.use(
      http.get('/api/v1/pedidos', ({ request }) => {
        consultas.push(new URL(request.url).searchParams.get('q') ?? '')
      }),
    )
    const { usuario } = renderizar()
    await ingresarComo(usuario)
    await screen.findByText('6 pedidos')
    await usuario.type(screen.getByRole('searchbox'), 'AS-50211')
    await screen.findByText('2 pedidos para «AS-50211»')

    expect(consultas).toEqual(['', 'AS-50211'])
  })
})
