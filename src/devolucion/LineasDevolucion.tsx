import type { LineaPedido, Motivo } from '../api/contrato'
import { MOTIVOS } from '../api/contrato'
import type { BorradorLinea } from '../dominio/borradorDevolucion'
import { ID_CAMPO } from './camposFormulario'
import { formatearPesos } from '../dominio/formato'
import { TEXTOS } from '../textos'
import { MensajeError, describirCon } from './MensajeError'

const T = TEXTOS.devolucion

interface Props {
  lineasPedido: LineaPedido[]
  borrador: Record<string, BorradorLinea>
  errores: Record<string, string>
  onCambiar: (producto: string, cambio: Partial<BorradorLinea>) => void
}

function LineaNoDevolvible({ linea }: Readonly<{ linea: LineaPedido }>) {
  return (
    <div className="linea">
      <span>
        {linea.descripcion} · {linea.cantidad} × {formatearPesos(linea.precio_catalogo)}
      </span>
      <span className="ayuda">{T.ayudaVenta}</span>
    </div>
  )
}

function LineaDevolvible({ linea, valor, errores, onCambiar }: Readonly<{
  linea: LineaPedido
  valor: BorradorLinea
  errores: Record<string, string>
  onCambiar: (cambio: Partial<BorradorLinea>) => void
}>) {
  const idCantidad = ID_CAMPO.cantidad(linea.producto)
  const idMotivo = ID_CAMPO.motivo(linea.producto)
  return (
    <div className="linea">
      <div>
        <input
          id={ID_CAMPO.linea(linea.producto)}
          type="checkbox"
          checked={valor.seleccionada}
          onChange={(e) => onCambiar({ seleccionada: e.target.checked })}
        />{' '}
        <label htmlFor={ID_CAMPO.linea(linea.producto)} className="en-linea">
          {T.devolver(linea.descripcion)}
        </label>
        <p className="ayuda">
          {linea.cantidad} × {formatearPesos(linea.precio_catalogo)}
        </p>
      </div>
      {valor.seleccionada && (
        <>
          <div className="campo">
            <label htmlFor={idCantidad}>
              {T.cantidad} ({T.de(linea.cantidad)})
            </label>
            <input
              id={idCantidad}
              type="number"
              min={1}
              max={linea.cantidad}
              value={valor.cantidad}
              onChange={(e) => onCambiar({ cantidad: e.target.value })}
              {...describirCon(idCantidad, errores)}
            />
            <MensajeError id={idCantidad} errores={errores} />
          </div>
          <div className="campo">
            <label htmlFor={idMotivo}>{T.motivo}</label>
            <select
              id={idMotivo}
              value={valor.motivo}
              onChange={(e) => onCambiar({ motivo: e.target.value as Motivo })}
              {...describirCon(idMotivo, errores)}
            >
              <option value="">{T.elegir}</option>
              {MOTIVOS.map((motivo) => (
                <option key={motivo} value={motivo}>
                  {TEXTOS.motivos[motivo]}
                </option>
              ))}
            </select>
            <MensajeError id={idMotivo} errores={errores} />
          </div>
        </>
      )}
    </div>
  )
}

export function LineasDevolucion({ lineasPedido, borrador, errores, onCambiar }: Readonly<Props>) {
  return (
    <fieldset id={ID_CAMPO.lineas} tabIndex={-1} {...describirCon(ID_CAMPO.lineas, errores)}>
      <legend>{T.productos}</legend>
      <MensajeError id={ID_CAMPO.lineas} errores={errores} />
      {lineasPedido.map((linea) =>
        linea.devolvible ? (
          <LineaDevolvible
            key={linea.producto}
            linea={linea}
            valor={borrador[linea.producto]}
            errores={errores}
            onCambiar={(cambio) => onCambiar(linea.producto, cambio)}
          />
        ) : (
          <LineaNoDevolvible key={linea.producto} linea={linea} />
        ),
      )}
    </fieldset>
  )
}
