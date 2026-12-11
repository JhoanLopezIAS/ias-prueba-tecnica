import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { renderizar, ingresarComo } from '../pruebas/renderizar'
import { servidorApi } from '../pruebas/servidorApi'
import { reiniciarApiSimulada, usarEscenario } from '../mocks/apiSimulada'
import { PEDIDOS_EJEMPLO } from '../mocks/datos'
import { violacionesDeAccesibilidad } from '../pruebas/accesibilidad'

function textoDeFila(pedidoId: string): string {
  const celda = screen.getByRole('cell', { name: pedidoId })
  return (celda.closest('[role="row"]') as HTMLElement).textContent ?? ''
}

describe('Consulta de pedidos', () => {
  it('muestra el estado de carga y luego los pedidos de C-17 como los ve la agente', async () => {
    reiniciarApiSimulada({ pedidos: PEDIDOS_EJEMPLO, latenciaMs: 50 })
    const { usuario } = renderizar()
    await ingresarComo(usuario)

    expect(screen.getByRole('status')).toHaveTextContent('Cargando pedidos…')
    expect(await screen.findByText('6 pedidos')).toBeInTheDocument()

    const fila = textoDeFila('P-1708812')
    expect(fila).toContain('AS-50211')
    expect(fila).toContain('Luz Dary Ospina Gómez')
    expect(fila).toContain('Rionegro')
    expect(fila).toContain('Entregado')
    expect(fila).toMatch(/\$\s306\.160/)
    expect(fila).toContain('09 de nov de 2026, 09:05')
    expect(fila).toContain('vie, 13 nov 2026')
  })

  it.each([
    ['P-1708812', 'AS-50211', 'Luz Dary Ospina Gómez', 'Rionegro', 'Entregado', '306.160', '09 de nov de 2026, 09:05', 'vie, 13 nov 2026'],
    ['P-1709377', 'AS-50237', 'Gloria Patricia Arango Mejía', 'Marinilla', 'Entregado', '114.275', '10 de nov de 2026, 11:32', 'vie, 13 nov 2026'],
    ['P-1711530', 'AS-48790', 'María Camila Peña Ríos', 'Pereira', 'En ruta', '138.540', '12 de nov de 2026, 17:47', 'vie, 20 nov 2026'],
    ['P-1712088', 'AS-51902', 'Yurany Cardona Henao', 'Manizales', 'Entregado', '73.350', '12 de nov de 2026, 22:20', 'mié, 18 nov 2026'],
    ['P-1713350', 'AS-49015', 'Ana Lucía Pena Villa', 'Armenia', 'En ruta', '212.000', '15 de nov de 2026, 14:02', 'mar, 24 nov 2026'],
    ['P-1714456', 'AS-50211', 'Luz Dary Ospina Gómez', 'Rionegro', 'Registrado', '161.850', '17 de nov de 2026, 20:15', 'Sin ruta'],
  ])('muestra %s con todos sus datos en hora de Colombia', async (pedido, ...esperados) => {
    const { usuario } = renderizar()
    await ingresarComo(usuario)
    await screen.findByText('6 pedidos')
    const fila = textoDeFila(pedido)
    for (const dato of esperados) expect(fila).toContain(dato)
  })

  it('muestra la hora de Colombia aunque el equipo esté en otra zona horaria', async () => {
    const { usuario } = renderizar()
    await ingresarComo(usuario)
    await screen.findByText('6 pedidos')
    // 2026-11-13T03:20Z es el 12 de noviembre a las 22:20 en Colombia.
    expect(textoDeFila('P-1712088')).toContain('12 de nov de 2026, 22:20')
  })

  it('muestra «Sin ruta» cuando el pedido no tiene fecha de entrega', async () => {
    const { usuario } = renderizar()
    await ingresarComo(usuario)
    await screen.findByText('6 pedidos')
    expect(textoDeFila('P-1714456')).toContain('Sin ruta')
  })

  it('solo ofrece la devolución en pedidos entregados', async () => {
    const { usuario } = renderizar()
    await ingresarComo(usuario)
    await screen.findByText('6 pedidos')
    const botones = screen.getAllByRole('button', { name: /Solicitar devolución del pedido/ })
    expect(botones.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Solicitar devolución del pedido P-1712088 de Yurany Cardona Henao',
      'Solicitar devolución del pedido P-1709377 de Gloria Patricia Arango Mejía',
      'Solicitar devolución del pedido P-1708812 de Luz Dary Ospina Gómez',
    ])
  })

  it('busca por código de asesora y muestra para qué búsqueda son los resultados', async () => {
    const { usuario } = renderizar()
    await ingresarComo(usuario)
    await screen.findByText('6 pedidos')
    await usuario.type(screen.getByRole('searchbox'), 'AS-50211')

    expect(await screen.findByText('2 pedidos para «AS-50211»')).toBeInTheDocument()
    const tabla = screen.getByRole('table')
    expect(within(tabla).getByText('P-1708812')).toBeInTheDocument()
    expect(within(tabla).getByText('P-1714456')).toBeInTheDocument()
    expect(within(tabla).queryByText('P-1709377')).not.toBeInTheDocument()
  })

  it('busca por parte del nombre', async () => {
    const { usuario } = renderizar()
    await ingresarComo(usuario)
    await screen.findByText('6 pedidos')
    await usuario.type(screen.getByRole('searchbox'), 'cardona')
    expect(await screen.findByText('1 pedido para «cardona»')).toBeInTheDocument()
    expect(screen.getByText('P-1712088')).toBeInTheDocument()
  })

  it('muestra el estado vacío cuando la búsqueda no encuentra pedidos', async () => {
    const { usuario } = renderizar()
    await ingresarComo(usuario)
    await screen.findByText('6 pedidos')
    await usuario.type(screen.getByRole('searchbox'), 'AS-99999')
    expect(await screen.findByText(/No hay pedidos de C-17 para «AS-99999»/)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('muestra el error 503 con el tiempo de espera y permite reintentar', async () => {
    usarEscenario('no-disponible')
    const { usuario } = renderizar()
    await ingresarComo(usuario)

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('El servicio no está disponible. Intente de nuevo en 5 segundos.')

    usarEscenario('normal')
    await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('6 pedidos')).toBeInTheDocument()
  })

  it('muestra un error genérico si la respuesta no es del contrato', async () => {
    servidorApi.use(http.get('/api/v1/pedidos', () => HttpResponse.json({}, { status: 500 })))
    const { usuario } = renderizar()
    await ingresarComo(usuario)
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar los pedidos.')
  })

  it('no tiene violaciones automáticas de accesibilidad', async () => {
    const { usuario, container } = renderizar()
    await ingresarComo(usuario)
    await screen.findByText('6 pedidos')
    await waitFor(async () => expect(await violacionesDeAccesibilidad(container)).toEqual([]))
  })
})
