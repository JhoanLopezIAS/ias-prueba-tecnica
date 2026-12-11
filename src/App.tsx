import { useEffect, useRef, useState } from 'react'
import { DialogoReingreso } from './sesion/DialogoReingreso'
import { FormularioIngreso } from './sesion/FormularioIngreso'
import { useSesion } from './sesion/ProveedorSesion'
import { MENU, renderizarPantalla, type Ruta } from './pantallas'
import { TEXTOS } from './textos'

const RUTA_INICIAL: Ruta = { pantalla: 'consulta-pedidos' }

export function App() {
  const sesion = useSesion()
  const [ruta, setRuta] = useState<Ruta>(RUTA_INICIAL)
  const ultimoFoco = useRef<HTMLElement | null>(null)

  // Al volver a ingresar, el foco regresa al control donde estaba la agente.
  useEffect(() => {
    if (!sesion.vencida && ultimoFoco.current?.isConnected) ultimoFoco.current.focus()
  }, [sesion.vencida])

  // Otra agente no debe heredar la pantalla ni el pedido de la llamada anterior.
  const alIngresar = (agente: string) => {
    if (agente !== sesion.agente) setRuta(RUTA_INICIAL)
    sesion.ingresar(agente)
  }

  if (sesion.agente === null) {
    return (
      <main className="ingreso">
        <FormularioIngreso
          titulo={TEXTOS.sesion.tituloIngreso}
          onIngresar={alIngresar}
        />
      </main>
    )
  }

  return (
    <>
      <div className="app" inert={sesion.vencida} onFocus={(e) => (ultimoFoco.current = e.target)}>
        <header className="barra">
          <span className="marca">{TEXTOS.app.titulo}</span>
          <nav aria-label={TEXTOS.app.navegacion}>
            {MENU.map((entrada) => (
              <button key={entrada.ruta.pantalla} type="button" className="enlace" onClick={() => setRuta(entrada.ruta)}>
                {entrada.titulo}
              </button>
            ))}
          </nav>
          <span>{TEXTOS.app.agente(sesion.agente)}</span>
          <button type="button" className="secundario" onClick={sesion.cerrar}>
            {TEXTOS.app.cerrarSesion}
          </button>
        </header>
        <main key={sesion.generacion}>{renderizarPantalla(ruta, setRuta)}</main>
      </div>
      {sesion.vencida && <DialogoReingreso onIngresar={alIngresar} />}
    </>
  )
}
