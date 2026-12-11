import { ErrorApi } from '../api/cliente'
import type { PedidoDetalle } from '../api/contrato'
import { formatearFechaCivil } from '../dominio/formato'
import { TEXTOS } from '../textos'
import { FormularioDevolucion } from './FormularioDevolucion'
import { usePedido } from './usePedido'

const T = TEXTOS.devolucion

interface Props {
  pedidoId: string
  onVolver: () => void
}

function CabeceraPedido({ pedido }: Readonly<{ pedido: PedidoDetalle }>) {
  return (
    <dl id="dev-cabecera" className="cabecera-pedido">
      <div>
        <dt>{T.asesora}</dt>
        <dd>
          {pedido.asesora} · {pedido.nombre_asesora}
        </dd>
      </div>
      <div>
        <dt>{T.documentoEnmascarado}</dt>
        <dd>{pedido.documento_asesora}</dd>
      </div>
      {pedido.fecha_entrega && (
        <div>
          <dt>{T.entrega}</dt>
          <dd>{formatearFechaCivil(pedido.fecha_entrega)}</dd>
        </div>
      )}
    </dl>
  )
}

function Contenido({ pedidoId, onVolver }: Readonly<Props>) {
  const consulta = usePedido(pedidoId)
  if (consulta.isPending) return <p role="status">{T.cargando}</p>
  // Con datos ya cargados, un error posterior (como la sesión vencida) no debe desmontar el borrador.
  if (!consulta.data) {
    const noExiste = consulta.error instanceof ErrorApi && consulta.error.status === 404
    return <p role="alert" className="aviso error">{noExiste ? T.noEncontrado : T.errorCarga}</p>
  }
  const pedido = consulta.data
  return (
    <>
      <CabeceraPedido pedido={pedido} />
      {pedido.estado === 'ENTREGADO' ? (
        <FormularioDevolucion pedido={pedido} onVolver={onVolver} />
      ) : (
        <p className="aviso">{T.noEntregado}</p>
      )}
    </>
  )
}

export function SolicitudDevolucion({ pedidoId, onVolver }: Readonly<Props>) {
  return (
    <section aria-labelledby="dev-titulo">
      <p>
        <button type="button" className="enlace" onClick={onVolver}>
          {T.volver}
        </button>
      </p>
      <h1 id="dev-titulo">{T.titulo(pedidoId)}</h1>
      <Contenido pedidoId={pedidoId} onVolver={onVolver} />
    </section>
  )
}
