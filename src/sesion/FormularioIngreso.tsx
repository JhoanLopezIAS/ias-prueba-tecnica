import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { TEXTOS } from '../textos'

const FORMATO_AGENTE = /^AG-\d{3}$/

interface Props {
  titulo: string
  explicacion?: string
  onIngresar: (agente: string) => void
}

export function FormularioIngreso({ titulo, explicacion, onIngresar }: Readonly<Props>) {
  const id = useId()
  const campo = useRef<HTMLInputElement>(null)
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState(false)

  useEffect(() => campo.current?.focus(), [])

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    const normalizado = codigo.trim().toUpperCase()
    if (!FORMATO_AGENTE.test(normalizado)) {
      setError(true)
      campo.current?.focus()
      return
    }
    onIngresar(normalizado)
  }

  return (
    <form onSubmit={enviar} noValidate aria-labelledby={`${id}-titulo`} className="tarjeta">
      <h2 id={`${id}-titulo`}>{titulo}</h2>
      {explicacion && <p>{explicacion}</p>}
      <label htmlFor={`${id}-codigo`}>{TEXTOS.sesion.codigoAgente}</label>
      <p id={`${id}-ayuda`} className="ayuda">{TEXTOS.sesion.ayudaCodigo}</p>
      <input
        ref={campo}
        id={`${id}-codigo`}
        value={codigo}
        onChange={(e) => setCodigo(e.target.value)}
        autoComplete="username"
        aria-invalid={error}
        aria-describedby={error ? `${id}-ayuda ${id}-error` : `${id}-ayuda`}
      />
      {error && (
        <p id={`${id}-error`} className="error">
          {TEXTOS.sesion.errorCodigo}
        </p>
      )}
      <button type="submit">{TEXTOS.sesion.ingresar}</button>
    </form>
  )
}
