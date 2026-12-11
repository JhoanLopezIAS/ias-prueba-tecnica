import { useEffect, useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { PedidoResumen } from '../api/contrato'
import { formatearFechaCivil, formatearInstante, formatearPesos } from '../dominio/formato'
import { TEXTOS } from '../textos'
import { CONFIGURACION } from '../configuracion'

const ALTO_FILA_PX = 44
const FILAS_ANTES_DE_PEDIR_MAS = 40
const COLUMNAS = TEXTOS.consulta.columnas

interface Props {
  pedidos: PedidoResumen[]
  total: number
  hayMas: boolean
  cargandoMas: boolean
  onPedirMas: () => void
  onSolicitarDevolucion: (pedidoId: string) => void
}

function FilaPedido({ pedido, onSolicitarDevolucion }: Readonly<{ pedido: PedidoResumen; onSolicitarDevolucion: (id: string) => void }>) {
  return (
    <>
      <div role="cell">{pedido.id}</div>
      <div role="cell">
        <span className="codigo">{pedido.asesora}</span> {pedido.nombre_asesora}
      </div>
      <div role="cell">{pedido.municipio}</div>
      <div role="cell">
        <span className={`estado estado-${pedido.estado}`}>{TEXTOS.estados[pedido.estado]}</span>
      </div>
      <div role="cell" className="numero">{formatearPesos(pedido.valor_a_pagar)}</div>
      <div role="cell">{formatearInstante(pedido.registrado_en)}</div>
      <div role="cell">{pedido.fecha_entrega ? formatearFechaCivil(pedido.fecha_entrega) : TEXTOS.consulta.sinRuta}</div>
      <div role="cell">
        {pedido.estado === 'ENTREGADO' && (
          <button
            type="button"
            className="secundario"
            aria-label={TEXTOS.consulta.etiquetaDevolucion(pedido.id, pedido.nombre_asesora)}
            onClick={() => onSolicitarDevolucion(pedido.id)}
          >
            {TEXTOS.consulta.solicitarDevolucion}
          </button>
        )}
      </div>
    </>
  )
}

export function TablaPedidos({ pedidos, total, hayMas, cargandoMas, onPedirMas, onSolicitarDevolucion }: Readonly<Props>) {
  const contenedor = useRef<HTMLDivElement>(null)
  const cuerpo = useRef<HTMLDivElement>(null)
  const virtualizador = useVirtualizer({
    count: pedidos.length,
    getScrollElement: () => contenedor.current,
    estimateSize: () => ALTO_FILA_PX,
    // Las filas se miden: con zoom de texto o más espaciado un nombre largo ocupa dos líneas y la fila crece.
    measureElement: (elemento) => elemento.getBoundingClientRect().height || ALTO_FILA_PX,
    scrollMargin: cuerpo.current?.offsetTop ?? 0,
    overscan: 10,
  })
  const filas = virtualizador.getVirtualItems()
  const ultimaVisible = filas.at(-1)?.index ?? 0
  const margen = virtualizador.options.scrollMargin
  const titulo = TEXTOS.consulta.titulo(CONFIGURACION.campana)

  useEffect(() => {
    if (hayMas && !cargandoMas && ultimaVisible >= pedidos.length - FILAS_ANTES_DE_PEDIR_MAS) onPedirMas()
  }, [hayMas, cargandoMas, ultimaVisible, pedidos.length, onPedirMas])

  return (
    <>
      <div ref={contenedor} className="tabla" role="region" tabIndex={0} aria-label={titulo}>
        <div role="table" aria-rowcount={total + 1} aria-label={titulo} className="tabla-contenido">
          <div role="rowgroup" className="encabezado-tabla">
            <div role="row" aria-rowindex={1} className="fila encabezado">
              {Object.values(COLUMNAS).map((columna) => (
                <div role="columnheader" key={columna}>
                  {columna}
                </div>
              ))}
            </div>
          </div>
          <div ref={cuerpo} role="rowgroup" style={{ height: virtualizador.getTotalSize(), position: 'relative' }}>
            {filas.map((fila) => (
              <div
                role="row"
                key={pedidos[fila.index].id}
                ref={virtualizador.measureElement}
                data-index={fila.index}
                aria-rowindex={fila.index + 2}
                className="fila"
                style={{ position: 'absolute', top: 0, left: 0, right: 0, transform: `translateY(${fila.start - margen}px)` }}
              >
                <FilaPedido pedido={pedidos[fila.index]} onSolicitarDevolucion={onSolicitarDevolucion} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <p role="status" className="ayuda">
        {cargandoMas ? TEXTOS.consulta.cargandoMas : ''}
      </p>
    </>
  )
}
