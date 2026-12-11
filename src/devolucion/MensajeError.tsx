export function idError(id: string): string {
  return `${id}-error`
}

export function describirCon(id: string, errores: Record<string, string>) {
  const tieneError = id in errores
  return { 'aria-invalid': tieneError, 'aria-describedby': tieneError ? idError(id) : undefined }
}

export function MensajeError({ id, errores }: Readonly<{ id: string; errores: Record<string, string> }>) {
  if (!(id in errores)) return null
  return (
    <p id={idError(id)} className="error">
      {errores[id]}
    </p>
  )
}
