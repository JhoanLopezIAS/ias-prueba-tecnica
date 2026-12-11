export const ZONA_HORARIA_COLOMBIA = 'America/Bogota'
const LOCALE = 'es-CO'

const formatoPesos = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

const formatoInstante = new Intl.DateTimeFormat(LOCALE, {
  timeZone: ZONA_HORARIA_COLOMBIA,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const formatoFechaCivil = new Intl.DateTimeFormat(LOCALE, {
  timeZone: 'UTC',
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function formatearPesos(valor: number): string {
  return formatoPesos.format(valor)
}

export function formatearInstante(instanteIso: string): string {
  return formatoInstante.format(new Date(instanteIso))
}

// La fecha civil no tiene zona: se interpreta en UTC para que ningún desfase la mueva de día.
export function formatearFechaCivil(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-').map((parte) => Number.parseInt(parte, 10))
  return formatoFechaCivil.format(new Date(Date.UTC(anio, mes - 1, dia)))
}
