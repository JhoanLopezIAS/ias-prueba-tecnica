const FORMATO_CAMPANA = /^C-\d{1,2}$/

export interface Configuracion {
  campana: string
}

export function leerConfiguracion(entorno: Record<string, string | undefined>): Configuracion {
  const campana = entorno.VITE_CAMPANA?.trim() ?? ''
  if (!FORMATO_CAMPANA.test(campana)) {
    throw new Error(`VITE_CAMPANA debe tener el formato C-NN (valor recibido: «${campana}»). Revise el archivo .env del ambiente.`)
  }
  return { campana }
}

export const CONFIGURACION = leerConfiguracion(import.meta.env)
