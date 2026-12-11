import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { QueryClient } from '@tanstack/react-query'
import { Proveedores } from '../Proveedores'
import { App } from '../App'

function clienteDePrueba(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
}

export function renderizar(elemento: ReactElement = <App />, opciones: { inactividadMs?: number } = {}) {
  const usuario = userEvent.setup()
  const resultado = render(
    <Proveedores cliente={clienteDePrueba()} inactividadMs={opciones.inactividadMs}>
      {elemento}
    </Proveedores>,
  )
  return { usuario, ...resultado }
}

export async function ingresarComo(usuario: ReturnType<typeof userEvent.setup>, agente = 'AG-112') {
  const { screen } = await import('@testing-library/react')
  await usuario.type(screen.getByLabelText('Código de agente'), agente)
  await usuario.click(screen.getByRole('button', { name: 'Ingresar' }))
}
