import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Proveedores } from './Proveedores'
import './estilos.css'

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Falta el elemento #root en index.html')

void import('./mocks/navegador').then(async ({ iniciarApiSimulada }) => {
  await iniciarApiSimulada()
  createRoot(raiz).render(
    <StrictMode>
      <Proveedores>
        <App />
      </Proveedores>
    </StrictMode>,
  )
})
