# Incidente del 17 de noviembre de 2026 — DV-88120 en el pedido equivocado

## Qué pasó

AS-50211 (Luz Dary Ospina Gómez) llamó por un perfume Brisa defectuoso del pedido P-1708812. La agente AG-112 (puesto 14) registró la devolución DV-88120 en el pedido **P-1709377**, que es de **AS-50237** (Gloria Patricia Arango Mejía). El documento (XXXX4521) y la cuenta (XXXX7650) eran de AS-50211. El 18 de noviembre, abonos retuvo el pago porque la cuenta no es de la asesora del pedido, y AS-50211 reclamó.

## Línea de tiempo (hora de Colombia, puesto 14)

| Hora | Evento | Lectura |
|---|---|---|
| 10:13:20 | Entra la llamada LL-77031 | |
| 10:14:03.101 → 10:14:04.120 | 5 búsquedas, una por tecla: `AS-5`, `AS-50`, `AS-502`, `AS-5021`, `AS-50211` (req 201 a 205) | La v1 busca con cada tecla |
| 10:14:04.470 | Responde `AS-50211` (req 205): 1 resultado, P-1708812 | **Respuesta correcta** |
| 10:14:04.519 | Responde `AS-5021` (req 204), 14 filas, **y reemplaza la lista** | Llega una respuesta más vieja |
| 10:14:05.240 | Responde `AS-5` (req 201), 200 filas, y reemplaza la lista | |
| 10:14:05.410 | Responde `AS-50` (req 202), 200 filas, y reemplaza la lista | |
| 10:14:05.866 | Responde `AS-502` (req 203), 128 filas, y **es la última que se pinta** | La lista queda con los pedidos de `AS-502…` |
| 10:14:06.002 | El campo de búsqueda dice `AS-50211` | La agente ve «AS-50211» arriba y una lista de códigos `AS-502…` |
| 10:14:09.733 | Clic en la fila 2: P-1709377 de AS-50237 | AS-50237 empieza por `AS-502` |
| 10:14:10.002 | Se abre el formulario del pedido P-1709377 (3 líneas, incluye un perfume Brisa) | Nada en pantalla delata el error |
| 10:22:31 | La sesión vence mientras la asesora busca sus documentos | |
| 10:22:58 | La agente vuelve a entrar y la v1 **restaura el borrador desde el almacenamiento local** (pedido P-1709377, 9 campos) | Además, deja datos personales en el navegador |
| 10:25:47 | `POST /pedidos/P-1709377/devoluciones` → **201**, `asesora=AS-50237 documento=XXXX4521 abono=XXXX7650 verificacion_titular=no_implementada` | La API acepta un titular que no es el de la asesora |
| 18-nov 08:05 | Abonos retiene DV-88120: la cuenta no es de AS-50237 | El control llega un día tarde |

## Hipótesis y evidencia

| # | Hipótesis (de quién) | Evidencia | Veredicto |
|---|---|---|---|
| H1 | La caché del proxy sirvió una lista vieja (infraestructura) | `proxy INFO cache de /api/v1/pedidos* deshabilitada desde 2026-10-01`, y todas las respuestas del día dicen `cache=MISS` | **Descartada** |
| H2 | La búsqueda de la API devuelve pedidos de otra asesora (desarrollo) | Cada respuesta corresponde a su `q`: `q=AS-50211` devolvió 1 resultado (P-1708812) a las 10:14:04.470. La consulta del 18 de noviembre devuelve 2 porque P-1714456 se registró el 17 a las 20:15 (01:15 UTC del 18), después de la llamada. La búsqueda de web-07 (`AS-48790` → P-1711530) también fue correcta | **Descartada** |
| H3 | La agente eligió mal la fila (supervisor) | Es cierto que hizo clic en la fila 2, P-1709377. Pero la lista que tenía en pantalla no era la de `AS-50211`: era la de `AS-502` | **Parcial**: es la consecuencia, no la causa |
| H4 | «La lista solo mostraba pedidos de AS-50211» (agente) | El campo decía `AS-50211` (DEBUG 10:14:06.002), pero la última lista pintada fue la de req 14-203, con 128 filas | **Explicada**: lo que vio arriba no correspondía con la lista |
| H5 | El cliente pinta las respuestas en el orden en que llegan, no en el orden en que se pidieron (análisis propio) | Las respuestas llegaron en orden 205, 204, 201, 202, 203 y cada una generó un `lista actualizada`. Las búsquedas cortas tardaron unos 2 s y la exacta, 340 ms | **Confirmada** |

## Causa raíz

**Condición de carrera en la búsqueda de la v1.** Se lanza una petición por tecla, no se cancelan las anteriores y cada respuesta reemplaza la lista sin comprobar que sea de la búsqueda actual. La respuesta de `AS-502` llegó última y dejó en pantalla pedidos de otras asesoras, mientras el campo seguía diciendo `AS-50211`.

**Por qué el error llegó hasta el pago** (factores que lo permitieron):

1. **La API no verificaba al titular** (`verificacion_titular=no_implementada`). El documento XXXX4521 no era el de AS-50237 (XXXX0938) y aun así respondió 201. El contrato nuevo cierra esto con `422 TITULAR_NO_COINCIDE`.
2. **El borrador persistía en `localStorage`.** Al volver a entrar se restauró el pedido equivocado sin que la agente lo revisara. Además, viola la Ley 1581: deja documento y cuenta en un navegador que comparten tres turnos.
3. **La pantalla no ayudaba a confirmar.** No mostraba de qué búsqueda era la lista, y el formulario no ponía a la vista el documento enmascarado para compararlo con el que dictaba la asesora.
4. **Búsqueda por tecla:** 5 peticiones en 1 s, y las cortas (`AS-5`) son las más caras (más de 2 s y 200 filas). Agranda la ventana de la carrera y la carga del servidor.

## Cómo lo evita esta aplicación

| Control | Dónde |
|---|---|
| Espera 300 ms a que la agente deje de escribir: una sola petición por búsqueda en lugar de una por tecla | `src/pedidos/useValorDiferido.ts` |
| La lista se guarda por búsqueda (`['pedidos', { q, orden }]`). La pantalla solo pinta los datos de la búsqueda actual; una respuesta vieja va a su propia entrada y nunca reemplaza la vista | `src/pedidos/usePedidos.ts` |
| La petición anterior se cancela (`AbortSignal`) cuando cambia la búsqueda | `src/api/pedidos.ts` |
| No se muestran los resultados anteriores mientras carga la nueva búsqueda (sin `placeholderData`) | `src/pedidos/usePedidos.ts` |
| La pantalla dice para qué búsqueda es la lista: «2 pedidos para «AS-50211»» | `src/pedidos/ConsultaPedidos.tsx` |
| El botón de cada fila nombra el pedido y la asesora: «Solicitar devolución del pedido P-1709377 de Gloria Patricia Arango Mejía» | `src/pedidos/TablaPedidos.tsx` |
| El formulario muestra la asesora (código y nombre) y su documento enmascarado, para confirmarlo con quien llama | `src/devolucion/SolicitudDevolucion.tsx` |
| El borrador vive solo en memoria. Al vencer la sesión, el formulario sigue montado debajo del diálogo de reingreso; si entra otra agente, se descarta | `src/sesion/ProveedorSesion.tsx`, `src/App.tsx` |
| `422 TITULAR_NO_COINCIDE` se muestra en el campo del documento | `src/devolucion/FormularioDevolucion.tsx` |
| Prueba que reproduce el incidente: la respuesta de `AS-5` llega 800 ms tarde y la lista de `AS-50211` no cambia | `src/pedidos/BusquedaConcurrente.test.tsx` |
| Prueba del 422 con los datos del incidente (P-1709377 con el documento de AS-50211) | `src/devolucion/SolicitudDevolucion.test.tsx` |

## Acciones fuera de esta aplicación (sus dueños)

- **Equipo de la API:** activar la verificación del titular (`422`) antes de salir a producción. Es el control que de verdad impide pagar a un tercero.
- **Soporte y abonos:** anular DV-88120 y registrar la devolución en P-1708812 con los datos de AS-50211.
- **Operación:** borrar el `localStorage` de la v1 en los 25 puestos. Tiene documentos y cuentas de asesoras.
