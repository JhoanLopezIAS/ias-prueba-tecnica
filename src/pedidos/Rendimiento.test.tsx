import { render, screen } from '@testing-library/react'
import { renderizar, ingresarComo } from '../pruebas/renderizar'
import { reiniciarApiSimulada } from '../mocks/apiSimulada'
import { generarPedidosC17, TOTAL_PEDIDOS_C17 } from '../mocks/datos'
import { listarPedidos } from '../api/pedidos'
import { ORDENES, type Orden } from '../api/contrato'
import { TablaPedidos } from './TablaPedidos'

const PRESUPUESTO_TAREA_MS = 200
const PRESUPUESTO_PRIMEROS_PEDIDOS_MS = 2000

// El mejor de 3 intentos descarta el ruido de las otras pruebas que corren en paralelo.
async function mejorDe3(tarea: () => Promise<void>): Promise<number> {
  const duraciones: number[] = []
  for (let intento = 0; intento < 3; intento++) {
    const inicio = performance.now()
    await tarea()
    duraciones.push(performance.now() - inicio)
  }
  return Math.min(...duraciones)
}

describe('Rendimiento con los 50.000 pedidos de C-17', () => {
  const pedidos = generarPedidosC17()

  beforeEach(() => reiniciarApiSimulada({ pedidos }))

  it('muestra los primeros pedidos en menos de 2 s', async () => {
    const { usuario } = renderizar()
    const inicio = performance.now()
    await ingresarComo(usuario)
    await screen.findByText('50.000 pedidos')
    const duracion = performance.now() - inicio
    console.info(`[medicion] primeros pedidos: ${duracion.toFixed(0)} ms`)
    expect(duracion).toBeLessThan(PRESUPUESTO_PRIMEROS_PEDIDOS_MS)
  })

  it('renderiza la lista con los 50.000 cargados en menos de 200 ms y solo pinta las filas visibles', () => {
    const inicio = performance.now()
    render(
      <TablaPedidos pedidos={pedidos} total={pedidos.length} hayMas={false} cargandoMas={false} onPedirMas={() => {}} onSolicitarDevolucion={() => {}} />,
    )
    const duracion = performance.now() - inicio
    const filasEnDom = screen.getAllByRole('row').length
    console.info(`[medicion] render de 50.000: ${duracion.toFixed(0)} ms, filas en el DOM: ${filasEnDom}`)
    expect(duracion).toBeLessThan(PRESUPUESTO_TAREA_MS)
    expect(filasEnDom).toBeLessThan(40)
  })

  it('la API simulada ordena y busca sin tareas de más de 200 ms (corre en el hilo principal del navegador)', async () => {
    const consultas: { q: string; orden: Orden }[] = [
      ...ORDENES.map((orden) => ({ q: '', orden })),
      { q: 'AS-5', orden: 'registrado_en_desc' },
      { q: 'peña', orden: 'valor_a_pagar_asc' },
    ]
    for (const filtro of consultas) {
      const duracion = await mejorDe3(async () => {
        reiniciarApiSimulada({ pedidos })
        await listarPedidos('sim.prueba', filtro, '')
      })
      console.info(`[medicion] q="${filtro.q}" orden=${filtro.orden}: ${duracion.toFixed(0)} ms`)
      expect(duracion).toBeLessThan(PRESUPUESTO_TAREA_MS)
    }
  })

  it.each<[Orden, (a: number, b: number) => boolean]>([
    ['valor_a_pagar_desc', (a, b) => a >= b],
    ['valor_a_pagar_asc', (a, b) => a <= b],
  ])('la API simulada recorre los 50.000 por cursor, sin repetir, en orden %s', async (orden, enOrden) => {
    const vistos = new Set<string>()
    let anterior: number | null = null
    let cursor = ''
    let paginas = 0
    do {
      const pagina = await listarPedidos('sim.prueba', { q: '', orden }, cursor)
      for (const pedido of pagina.items) {
        if (anterior !== null) expect(enOrden(anterior, pedido.valor_a_pagar)).toBe(true)
        anterior = pedido.valor_a_pagar
        vistos.add(pedido.id)
      }
      cursor = pagina.siguiente_cursor ?? ''
      paginas += 1
    } while (cursor !== '')
    expect(vistos.size).toBe(TOTAL_PEDIDOS_C17)
    expect(paginas).toBe(250)
  })
})
