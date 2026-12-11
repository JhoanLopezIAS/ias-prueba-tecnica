interface Props {
  pedidoId: string
  onVolver: () => void
}

export function SolicitudDevolucion({ pedidoId, onVolver }: Readonly<Props>) {
  return (
    <section>
      <h1>{pedidoId}</h1>
      <button type="button" onClick={onVolver}>
        Volver
      </button>
    </section>
  )
}
