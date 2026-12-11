import type { ReactNode } from 'react'
import { BANCOS, TIPOS_CUENTA, TIPOS_DOCUMENTO } from '../api/contrato'
import type { BorradorDevolucion } from '../dominio/borradorDevolucion'
import { ID_CAMPO } from './camposFormulario'
import { TEXTOS } from '../textos'
import { MensajeError, describirCon } from './MensajeError'

const T = TEXTOS.devolucion

type CampoAbono = 'tipo_documento' | 'numero_documento' | 'banco' | 'tipo_cuenta' | 'numero_cuenta'

interface Props {
  borrador: BorradorDevolucion
  errores: Record<string, string>
  onCambiar: (campo: CampoAbono, valor: string) => void
}

// Datos personales: sin autocompletado ni corrector para que el navegador no los guarde.
const SIN_MEMORIA = { autoComplete: 'off', spellCheck: false, autoCorrect: 'off', autoCapitalize: 'off' } as const

function Campo({ id, etiqueta, errores, children }: Readonly<{ id: string; etiqueta: string; errores: Record<string, string>; children: ReactNode }>) {
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      {children}
      <MensajeError id={id} errores={errores} />
    </div>
  )
}

function Selector({ id, valor, opciones, textos, errores, onCambiar }: Readonly<{
  id: string
  valor: string
  opciones: readonly string[]
  textos?: Record<string, string>
  errores: Record<string, string>
  onCambiar: (valor: string) => void
}>) {
  return (
    <select id={id} value={valor} onChange={(e) => onCambiar(e.target.value)} {...SIN_MEMORIA} {...describirCon(id, errores)}>
      {textos && <option value="">{T.elegir}</option>}
      {opciones.map((opcion) => (
        <option key={opcion} value={opcion}>
          {textos?.[opcion] ?? opcion}
        </option>
      ))}
    </select>
  )
}

function Numero({ id, valor, errores, onCambiar }: Readonly<{ id: string; valor: string; errores: Record<string, string>; onCambiar: (valor: string) => void }>) {
  return (
    <input id={id} inputMode="numeric" value={valor} onChange={(e) => onCambiar(e.target.value)} {...SIN_MEMORIA} {...describirCon(id, errores)} />
  )
}

export function CamposAbono({ borrador, errores, onCambiar }: Readonly<Props>) {
  return (
    <fieldset>
      <legend>{T.abono}</legend>
      <div className="campos-abono">
        <Campo id={ID_CAMPO.tipo_documento} etiqueta={T.tipoDocumento} errores={errores}>
          <Selector id={ID_CAMPO.tipo_documento} valor={borrador.tipo_documento} opciones={TIPOS_DOCUMENTO} errores={errores} onCambiar={(v) => onCambiar('tipo_documento', v)} />
        </Campo>
        <Campo id={ID_CAMPO.numero_documento} etiqueta={T.numeroDocumento} errores={errores}>
          <Numero id={ID_CAMPO.numero_documento} valor={borrador.numero_documento} errores={errores} onCambiar={(v) => onCambiar('numero_documento', v)} />
        </Campo>
        <Campo id={ID_CAMPO.banco} etiqueta={T.banco} errores={errores}>
          <Selector id={ID_CAMPO.banco} valor={borrador.banco} opciones={BANCOS} textos={TEXTOS.bancos} errores={errores} onCambiar={(v) => onCambiar('banco', v)} />
        </Campo>
        <Campo id={ID_CAMPO.tipo_cuenta} etiqueta={T.tipoCuenta} errores={errores}>
          <Selector id={ID_CAMPO.tipo_cuenta} valor={borrador.tipo_cuenta} opciones={TIPOS_CUENTA} textos={TEXTOS.tiposCuenta} errores={errores} onCambiar={(v) => onCambiar('tipo_cuenta', v)} />
        </Campo>
        <Campo id={ID_CAMPO.numero_cuenta} etiqueta={T.numeroCuenta} errores={errores}>
          <Numero id={ID_CAMPO.numero_cuenta} valor={borrador.numero_cuenta} errores={errores} onCambiar={(v) => onCambiar('numero_cuenta', v)} />
        </Campo>
      </div>
    </fieldset>
  )
}
