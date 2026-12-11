# Guía: agregar una pantalla (ejemplo: consulta de devoluciones)

Esta guía es para agregar la pantalla de consulta de devoluciones de la próxima campaña. Sirve igual para cualquier pantalla nueva. Sigue los pasos en orden y no te saltes las pruebas.

## 0. Antes de escribir código

1. **Pide el contrato al equipo de la API.** Hoy solo existen 3 endpoints, y ninguno lista devoluciones. Necesitas la ruta, los parámetros, el JSON de respuesta y los códigos de error. No inventes campos: si un dato no viene en el contrato, pídelo.
2. Lee `src/pedidos/` completo. Es la pantalla de referencia: copia su forma, no su código.
3. Corre `npm install` y `npm test`. Todo debe pasar antes de empezar.

> En los ejemplos se usa un endpoint **hipotético**, `GET /api/v1/devoluciones?campana=C-17&cursor=&tamano=200`. Cámbialo por el real.

## 1. Tipos del contrato — `src/api/contrato.ts`

Agrega las interfaces exactamente con los nombres de campo de la API (en `snake_case`, como llegan):

```ts
export const ESTADOS_DEVOLUCION = ['RADICADA', 'APROBADA', 'RECHAZADA'] as const
export type EstadoDevolucion = (typeof ESTADOS_DEVOLUCION)[number]

export interface DevolucionResumen {
  id: string
  pedido: string
  asesora: string
  estado: EstadoDevolucion
  valor_estimado: number
  radicada_en: string // instante ISO en UTC
}

export interface PaginaDevoluciones {
  items: DevolucionResumen[]
  total: number
  siguiente_cursor: string | null
}
```

## 2. Llamada a la API — `src/api/devoluciones.ts` (nuevo)

Usa siempre `pedirApi`, que ya pone el token, maneja los errores y no deja la respuesta en la caché del navegador:

```ts
import { pedirApi } from './cliente'
import type { PaginaDevoluciones } from './contrato'
import { CONFIGURACION } from '../configuracion'

export function listarDevoluciones(token: string, cursor: string, signal?: AbortSignal) {
  const parametros = new URLSearchParams({ campana: CONFIGURACION.campana, cursor, tamano: '200' })
  return pedirApi<PaginaDevoluciones>(`/devoluciones?${parametros.toString()}`, { token, signal })
}
```

## 3. API simulada — `src/mocks/apiSimulada.ts`

Agrega un manejador al arreglo `manejadores`. Empieza siempre con `verificarAcceso`, que simula la sesión y el 503:

```ts
http.get(`${URL_BASE_API}/devoluciones`, async ({ request }) => {
  const bloqueo = await verificarAcceso(request)
  if (bloqueo) return bloqueo
  return responder({ items: DEVOLUCIONES_EJEMPLO, total: DEVOLUCIONES_EJEMPLO.length, siguiente_cursor: null })
}),
```

Pon los datos de ejemplo en `src/mocks/datos.ts`.

## 4. Consulta — `src/devoluciones/useDevoluciones.ts` (carpeta nueva)

Copia el patrón de `src/pedidos/usePedidos.ts`:

- la clave de la consulta es una **constante** (`export const CLAVE_DEVOLUCIONES = 'devoluciones'`) y lleva todos los filtros;
- pasa `signal` a la API para cancelar las peticiones viejas;
- usa `enabled: token !== ''`;
- **no** uses `placeholderData`: mostraría datos de otra búsqueda (ver INCIDENTE.md).

## 5. Pantalla — `src/devoluciones/ConsultaDevoluciones.tsx`

Debe tener los cuatro estados, igual que `ConsultaPedidos.tsx`:

| Estado | Qué mostrar |
|---|---|
| Cargando | `<p role="status">` con el texto de carga |
| Error | `<div role="alert">` con el mensaje y un botón «Reintentar» |
| Vacío | Un mensaje que diga qué no se encontró |
| Con datos | La tabla |

Reglas:
- Si la lista puede pasar de 200 filas, usa una tabla virtual como `TablaPedidos.tsx`.
- Fechas con `formatearInstante` o `formatearFechaCivil` y montos con `formatearPesos`, de `src/dominio/formato.ts`. Nunca uses `toLocaleString()` suelto: mostraría la hora del equipo y no la de Colombia.
- Un solo `<h1>` por pantalla. Cada campo con su `<label>`.
- No guardes nada en `localStorage`, `sessionStorage` ni cookies (Ley 1581).

## 6. Textos — `src/textos.ts`

Agrega un bloque `devoluciones: { ... }` y el título del menú en `menu.consultaDevoluciones`. Ningún texto visible va escrito dentro del componente, tampoco los `aria-label`.

## 7. Registrar la pantalla — `src/pantallas.tsx`

Es el **único** archivo de navegación. Haz tres cambios:

```ts
// 1. Agrega la ruta
export type Ruta =
  | { pantalla: 'consulta-pedidos' }
  | { pantalla: 'solicitud-devolucion'; pedidoId: string }
  | { pantalla: 'consulta-devoluciones' }

// 2. Agrégala al menú
export const MENU: EntradaMenu[] = [
  { ruta: { pantalla: 'consulta-pedidos' }, titulo: TEXTOS.menu.consultaPedidos },
  { ruta: { pantalla: 'consulta-devoluciones' }, titulo: TEXTOS.menu.consultaDevoluciones },
]

// 3. Agrega el caso en renderizarPantalla
case 'consulta-devoluciones':
  return <ConsultaDevoluciones />
```

Si olvidas el caso del `switch`, TypeScript marca un error en `pantallaSinRegistrar(ruta)`. Corre `npm run typecheck`.

## 8. Pruebas — `src/devoluciones/ConsultaDevoluciones.test.tsx`

Copia la estructura de `src/pedidos/ConsultaPedidos.test.tsx`. Como mínimo:

- [ ] muestra los datos como los ve la agente (fecha en hora de Colombia, montos en pesos);
- [ ] estado vacío;
- [ ] error 503 con «Reintentar» (usa `usarEscenario('no-disponible')`);
- [ ] sin violaciones de accesibilidad (`violacionesDeAccesibilidad(container)` debe dar `[]`).

Para entrar a tu pantalla en la prueba: `renderizar()`, `ingresarComo(usuario)` y clic en el botón del menú «Consulta de devoluciones».

## 9. Antes de abrir el PR

- [ ] `npm run typecheck`, `npm test` y `npm run build` pasan.
- [ ] Probaste con el teclado (Tab, Shift+Tab, Enter y espacio) en Chrome, Edge y Firefox, a 1366 × 768.
- [ ] No hay datos personales en el almacenamiento: en DevTools → Application → Storage debe estar vacío.
- [ ] Commits pequeños: `feat(devoluciones): ...`, `test(devoluciones): ...`.
- [ ] Anotaste en DECISIONES.md lo que decidiste y por qué.

Si algo de esta guía no te funciona, la guía está mal: corrígela en el mismo PR.
