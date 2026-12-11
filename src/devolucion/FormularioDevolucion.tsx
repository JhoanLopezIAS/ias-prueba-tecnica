import { useRef, useState, type FormEvent } from 'react'
import type { DevolucionRadicada } from '../api/contrato'
import type { PedidoDetalle } from '../api/contrato'
import { ErrorApi } from '../api/cliente'
import { borradorVacio, construirSolicitud, type BorradorDevolucion, type BorradorLinea } from '../dominio/borradorDevolucion'
import { ID_CAMPO, erroresPorControl, esCampoDelFormulario } from './camposFormulario'
import { MAXIMO_OBSERVACION, validarSolicitud } from '../dominio/validacionDevolucion'
import { formatearPesos } from '../dominio/formato'
import { TEXTOS } from '../textos'
import { CamposAbono } from './CamposAbono'
import { LineasDevolucion } from './LineasDevolucion'
import { MensajeError, describirCon } from './MensajeError'
import { useRegistrarDevolucion } from './useRegistrarDevolucion'

const T = TEXTOS.devolucion

interface Props {
  pedido: PedidoDetalle
  onVolver: () => void
}

function erroresDelServidor(error: unknown): Record<string, string> | null {
  if (!(error instanceof ErrorApi)) return null
  if (error.codigo === 'TITULAR_NO_COINCIDE') return { [ID_CAMPO.numero_documento]: T.titularNoCoincide }
  return null
}

function mensajeGeneral(error: unknown): string | null {
  if (!(error instanceof ErrorApi)) return error ? T.errorInesperado : null
  if (error.codigo === 'NO_DEVOLVIBLE') return T.noDevolvible
  if (error.status === 404) return T.noEncontrado
  if (error.status === 503) return T.noDisponible
  if (error.status === 400 && error.errores.some((e) => esCampoDelFormulario(e.campo))) return null
  if (error.status === 401 || error.codigo === 'TITULAR_NO_COINCIDE') return null
  return T.errorInesperado
}

function ResumenErrores({ errores, refResumen }: Readonly<{ errores: Record<string, string>; refResumen: React.RefObject<HTMLDivElement | null> }>) {
  const entradas = Object.entries(errores)
  if (entradas.length === 0) return null
  return (
    <div ref={refResumen} className="resumen-errores" role="group" tabIndex={-1} aria-labelledby="dev-resumen-titulo">
      <h2 id="dev-resumen-titulo">{T.resumenErrores}</h2>
      <ul>
        {entradas.map(([id, mensaje]) => (
          <li key={id}>
            <a href={`#${id}`}>{mensaje}</a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function FormularioDevolucion({ pedido, onVolver }: Readonly<Props>) {
  const [borrador, setBorrador] = useState<BorradorDevolucion>(() => borradorVacio(pedido.lineas))
  const [errores, setErrores] = useState<Record<string, string>>({})
  const refResumen = useRef<HTMLDivElement>(null)
  const registro = useRegistrarDevolucion(pedido.id)
  const [radicada, setRadicada] = useState<DevolucionRadicada | null>(null)

  const mostrarErrores = (nuevos: Record<string, string>) => {
    setErrores(nuevos)
    requestAnimationFrame(() => refResumen.current?.focus())
  }

  const cambiarLinea = (producto: string, cambio: Partial<BorradorLinea>) =>
    setBorrador((b) => ({ ...b, lineas: { ...b.lineas, [producto]: { ...b.lineas[producto], ...cambio } } }))

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    if (registro.isPending) return
    const solicitud = construirSolicitud(borrador)
    const validacion = validarSolicitud(solicitud, pedido.lineas)
    if (!validacion.valida) return mostrarErrores(erroresPorControl(validacion.errores, solicitud))
    setErrores({})
    registro.mutate(validacion.solicitud, {
      // Se limpian el borrador y la mutación para que el documento y la cuenta no sigan en memoria.
      onSuccess: (resultado) => {
        setBorrador(borradorVacio(pedido.lineas))
        setRadicada(resultado)
        registro.reset()
      },
      onError: (error) => {
        const delServidor =
          error instanceof ErrorApi && error.errores.length > 0
            ? erroresPorControl(error.errores, solicitud)
            : erroresDelServidor(error)
        if (delServidor && Object.keys(delServidor).length > 0) mostrarErrores(delServidor)
      },
    })
  }

  if (radicada) {
    return (
      <div role="status" className="aviso exito">
        <p>{T.radicada(radicada.id, formatearPesos(radicada.valor_estimado))}</p>
        <button type="button" onClick={onVolver}>
          {T.nuevaConsulta}
        </button>
      </div>
    )
  }

  const general = mensajeGeneral(registro.error)
  return (
    <form onSubmit={enviar} noValidate autoComplete="off" aria-describedby="dev-cabecera">
      <ResumenErrores errores={errores} refResumen={refResumen} />
      {general && (
        <p role="alert" className="aviso error">
          {general}
        </p>
      )}
      <LineasDevolucion lineasPedido={pedido.lineas} borrador={borrador.lineas} errores={errores} onCambiar={cambiarLinea} />
      <CamposAbono borrador={borrador} errores={errores} onCambiar={(campo, valor) => setBorrador((b) => ({ ...b, [campo]: valor }))} />
      <div className="campo">
        <label htmlFor={ID_CAMPO.observacion}>{T.observacion}</label>
        <textarea
          id={ID_CAMPO.observacion}
          maxLength={MAXIMO_OBSERVACION}
          value={borrador.observacion}
          onChange={(e) => setBorrador((b) => ({ ...b, observacion: e.target.value }))}
          {...describirCon(ID_CAMPO.observacion, errores)}
        />
        <MensajeError id={ID_CAMPO.observacion} errores={errores} />
      </div>
      <p>
        <button type="submit" disabled={registro.isPending} aria-disabled={registro.isPending}>
          {registro.isPending ? T.registrando : T.registrar}
        </button>
      </p>
    </form>
  )
}
