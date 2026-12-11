import { useCallback, useId, useState } from 'react'
import type { Orden } from '../api/contrato'
import { ORDENES } from '../api/contrato'
import { ErrorApi } from '../api/cliente'
import { TEXTOS } from '../textos'
import { CONFIGURACION } from '../configuracion'
import { TablaPedidos } from './TablaPedidos'
import { usePedidos } from './usePedidos'
import { useValorDiferido } from './useValorDiferido'

interface Props {
  onSolicitarDevolucion: (pedidoId: string) => void
}

function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi && error.status === 503) {
    return TEXTOS.consulta.noDisponible(error.reintentarEnSegundos ?? 5)
  }
  return TEXTOS.consulta.error
}

export function ConsultaPedidos({ onSolicitarDevolucion }: Readonly<Props>) {
  const id = useId()
  const [texto, setTexto] = useState('')
  const [orden, setOrden] = useState<Orden>('registrado_en_desc')
  const q = useValorDiferido(texto.trim())
  const consulta = usePedidos({ q, orden })
  const pedidos = consulta.data?.pages.flatMap((pagina) => pagina.items) ?? []
  const total = consulta.data?.pages[0]?.total ?? 0
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = consulta
  const pedirMas = useCallback(() => void fetchNextPage(), [fetchNextPage])

  return (
    <section aria-labelledby={`${id}-titulo`}>
      <h1 id={`${id}-titulo`}>{TEXTOS.consulta.titulo(CONFIGURACION.campana)}</h1>
      <search className="filtros">
        <div className="campo">
          <label htmlFor={`${id}-q`}>{TEXTOS.consulta.buscar}</label>
          <input
            id={`${id}-q`}
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            aria-describedby={`${id}-ayuda`}
          />
          <p id={`${id}-ayuda`} className="ayuda">{TEXTOS.consulta.ayudaBuscar}</p>
        </div>
        <div className="campo">
          <label htmlFor={`${id}-orden`}>{TEXTOS.consulta.ordenar}</label>
          <select id={`${id}-orden`} value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
            {ORDENES.map((opcion) => (
              <option key={opcion} value={opcion}>
                {TEXTOS.ordenes[opcion]}
              </option>
            ))}
          </select>
        </div>
      </search>

      {consulta.isPending && <p role="status">{TEXTOS.consulta.cargando}</p>}

      {consulta.isError && (
        <div role="alert" className="aviso error">
          <p>{mensajeDeError(consulta.error)}</p>
          <button type="button" onClick={() => void consulta.refetch()}>
            {TEXTOS.consulta.reintentar}
          </button>
        </div>
      )}

      {consulta.isSuccess && (
        <>
          <p role="status" className="conteo">
            {TEXTOS.consulta.resultados(total, q)}
          </p>
          {total === 0 ? (
            <p className="aviso">{TEXTOS.consulta.vacio(CONFIGURACION.campana, q)}</p>
          ) : (
            <TablaPedidos
              pedidos={pedidos}
              total={total}
              hayMas={hasNextPage}
              cargandoMas={isFetchingNextPage}
              onPedirMas={pedirMas}
              onSolicitarDevolucion={onSolicitarDevolucion}
            />
          )}
        </>
      )}
    </section>
  )
}
