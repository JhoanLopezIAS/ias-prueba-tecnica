import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Proveedores } from './Proveedores'
import './estilos.css'

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Falta el elemento #root en index.html')

function montar(elemento: HTMLElement): void {
  createRoot(elemento).render(
    <StrictMode>
      <Proveedores>
        <App />
      </Proveedores>
    </StrictMode>,
  )
}

// La comparación directa con import.meta.env deja que el build de producción elimine la simulación y sus datos.
if (import.meta.env.VITE_API_SIMULADA === 'true') {
  void import('./mocks/navegador').then(async ({ iniciarApiSimulada }) => {
    await iniciarApiSimulada()
    montar(raiz)
  })
} else {
  montar(raiz)
}
