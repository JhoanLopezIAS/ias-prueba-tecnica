import type { ReactNode } from 'react'
import { ConsultaPedidos } from './pedidos/ConsultaPedidos'
import { PantallaDevolucion } from './devolucion/PantallaDevolucion'
import { TEXTOS } from './textos'

export type Ruta = { pantalla: 'consulta-pedidos' } | { pantalla: 'solicitud-devolucion'; pedidoId: string }

type Navegar = (ruta: Ruta) => void

interface EntradaMenu {
  ruta: Ruta
  titulo: string
}

export const MENU: EntradaMenu[] = [{ ruta: { pantalla: 'consulta-pedidos' }, titulo: TEXTOS.menu.consultaPedidos }]

export function renderizarPantalla(ruta: Ruta, navegar: Navegar): ReactNode {
  switch (ruta.pantalla) {
    case 'consulta-pedidos':
      return (
        <ConsultaPedidos
          onSolicitarDevolucion={(pedidoId) => navegar({ pantalla: 'solicitud-devolucion', pedidoId })}
        />
      )
    case 'solicitud-devolucion':
      return <PantallaDevolucion pedidoId={ruta.pedidoId} onVolver={() => navegar({ pantalla: 'consulta-pedidos' })} />
    default:
      return pantallaSinRegistrar(ruta)
  }
}

function pantallaSinRegistrar(ruta: never): never {
  throw new Error(`Pantalla sin registrar: ${JSON.stringify(ruta)}`)
}
