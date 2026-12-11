# Registro de decisiones — DS-FE-20261119-fm9l
Inicio: 16:07 · Fin de la Parte 1: 16:22 · Fin: <hora>

## Supuestos

| # | Supuesto | Por qué lo asumí | Qué cambiaría si es falso |
|---|---|---|---|
| S-01 | La API simulada toma como hoy el **19 de noviembre de 2026** | Es la fecha de la operación descrita («al 19 de noviembre C-17 tiene 50.000 pedidos»). Con la fecha real, todos los pedidos superan los 8 días y toda devolución daría 409 | Se cambia la constante `HOY_SIMULADO` en `src/mocks/datos.ts` |
| S-02 | La búsqueda compara el **inicio del código** o **parte del nombre**, sin distinguir mayúsculas ni tildes (`pena` encuentra «Peña») | El contrato dice «código (o su inicio) o parte de su nombre». La v1 encontró 37 resultados para «Peña» | Solo cambia la API simulada; el cliente envía `q` tal cual |
| S-03 | El ingreso simulado solo pide el código de agente `AG-NNN` | El contrato no tiene endpoint de sesión y se pidió no integrar proveedores reales | Ver D-11 |
| S-04 | La sesión vence **en el servidor** a los 10 min sin peticiones; el cliente se entera por el `401` y, además, oculta la pantalla tras 10 min sin peticiones | El enunciado dice «sin peticiones a la API»: eso lo decide el servidor, pero la pantalla no debe quedar abierta si nadie hace peticiones | Ver D-10 |
| S-05 | «Recorrer los 50.000 en una sola lista» significa una lista continua que pide páginas al bajar, no descargar las 50.000 de una vez | Las 50.000 pesan unos 45 MB: más de 18 s con el canal de 20 Mbps completo, compartido por 25 puestos | Ver D-05 |
| S-06 | Si la sesión vence y entra **la misma agente**, se conserva lo digitado; si entra **otra**, se descarta | El enunciado pide no volver a digitar, y el glosario dice que en el cambio de turno otra agente usa el mismo navegador | Una línea en `ProveedorSesion.ingresar` |
| S-07 | La misma `Idempotency-Key` devuelve la respuesta original **aunque cambie el cuerpo** | Así lo dice el contrato | Ver D-12 |
| S-08 | El **valor estimado** del abono lo calcula la API | Viene en la respuesta `201`; el cliente no recalcula valores de negocio | — |
| S-09 | Los 44.994 pedidos generados usan códigos `AS-6xxxx` y `P-18xxxxx` | Para que no choquen con los 6 pedidos de ejemplo y las pruebas sean exactas | — |

## Decisiones

### D-01 React con TypeScript y Vite
- **Tema:** stack
- **Contexto:** hay que construir desde cero una aplicación cliente que corra en local, en Chrome, Edge y Firefox, aprobada por IAS.
- **Alternativas consideradas:**
  - *Next.js:* trae SSR y rutas, pero aquí no hay back propio ni SEO, y agrega un servidor Node que operar.
  - *Angular:* completo, pero más ceremonia para 2 pantallas y no es el stack del día a día del equipo.
  - *React + Vite:* aplicación estática, arranque en milisegundos, build simple.
- **Decisión:** React 19 + TypeScript estricto + Vite.
- **Por qué:** es una SPA interna sin SEO; Vite la sirve como archivos estáticos y es lo que el equipo usa a diario.
- **Consecuencias y trade-offs:** sin renderizado en servidor (no hace falta). TypeScript estricto detecta en compilación los errores de contrato.
- **Dónde se ve:** `package.json`, `vite.config.ts`, `tsconfig.json`.

### D-02 API simulada con MSW
- **Tema:** stack, pruebas
- **Contexto:** la API la construye otro equipo; hay que simular los 3 endpoints, sus errores y 50.000 pedidos.
- **Alternativas consideradas:**
  - *json-server:* solo hace CRUD; no maneja cursor, idempotencia, 401/422 ni `Retry-After`, y es otro proceso.
  - *Servidor Express propio:* otro proceso que mantener, y las pruebas necesitarían otra simulación aparte.
  - *Datos quemados en los componentes:* la app no usaría HTTP real; no prueba el contrato.
  - *MSW:* intercepta `fetch`; en el navegador usa un Service Worker y en las pruebas, Node.
- **Decisión:** MSW con un solo archivo de manejadores para el navegador y las pruebas.
- **Por qué:** el código de la app hace `fetch` real a las rutas del contrato. Cuando exista la API, se quita la simulación y no cambia nada más. Las pruebas usan exactamente la misma API simulada.
- **Consecuencias y trade-offs:** en el navegador la simulación corre en el hilo principal, algo que no pasará con la API real. Por eso se optimizó: ordena por claves numéricas y normaliza cada nombre distinto una sola vez. Ordenar o buscar sobre 50.000 tarda unos 35 a 45 ms; hay una prueba que exige menos de 200 ms. Las pruebas corren un archivo a la vez (`fileParallelism: false`): en paralelo, la competencia por la CPU volvía inestable la medición. La suite tarda unos 30 s en lugar de unos 10. Se carga con `import()` dinámico solo si `VITE_API_SIMULADA=true` (desarrollo y pruebas); el build de producción no la incluye, ni sus datos.
- **Dónde se ve:** `src/mocks/apiSimulada.ts`, `src/mocks/navegador.ts`, `src/pruebas/servidorApi.ts`.

### D-03 TanStack Query para los datos del servidor
- **Tema:** arquitectura, patrón
- **Contexto:** hay caché, paginación, cancelación, reintentos con `Retry-After` y, sobre todo, el incidente: respuestas viejas que pisan la lista.
- **Alternativas consideradas:**
  - *`useEffect` + `fetch` a mano:* es justo lo que falló en la v1; hay que programar cancelación, carreras y caché.
  - *Redux Toolkit + RTK Query:* resuelve lo mismo, pero trae un store global que aquí no se necesita.
  - *SWR:* más liviano, pero su paginación infinita y su cancelación son más limitadas.
- **Decisión:** TanStack Query v5 (`useInfiniteQuery`, `useQuery`, `useMutation`).
- **Por qué:** cada búsqueda tiene su propia clave (`['pedidos', { q, orden }]`), así la pantalla solo muestra datos de la clave actual. Además pasa un `AbortSignal` para cancelar lo viejo y trae la paginación por cursor resuelta.
- **Consecuencias y trade-offs:** es una dependencia más (unos 13 KB comprimidos). La caché vive **solo en memoria** (no se persiste) por la Ley 1581.
- **Dónde se ve:** `src/pedidos/usePedidos.ts`, `src/devolucion/usePedido.ts`, `src/Proveedores.tsx`.

### D-04 Búsqueda: esperar 300 ms, una clave por búsqueda, cancelar la anterior y no mostrar resultados viejos
- **Tema:** diseño, seguridad
- **Contexto:** causa raíz del incidente (ver INCIDENTE.md) y requisito de «buscar mientras la agente escribe».
- **Alternativas consideradas:**
  - *Buscar con cada tecla (v1):* 5 peticiones en 1 s y carreras.
  - *Botón «Buscar»:* elimina la carrera, pero no cumple «mientras escribe» y agrega un paso en cada llamada.
  - *Mínimo de caracteres:* evita `AS-5`, pero impide buscar nombres cortos.
  - *`placeholderData` (mostrar la lista anterior mientras carga):* se ve más fluido, pero repite el incidente: lista vieja con el campo nuevo.
- **Decisión:** espera de 300 ms + clave por búsqueda + `AbortSignal` + sin `placeholderData` + rótulo «N pedidos para «q»».
- **Por qué:** con esto, una respuesta tardía no puede pintarse sobre otra búsqueda. La espera baja de 5 a 1 las peticiones por búsqueda, lo que ayuda al canal de 20 Mbps.
- **Consecuencias y trade-offs:** 300 ms de espera percibida. Durante esa espera se sigue viendo la lista anterior, pero rotulada con su propia búsqueda.
- **Dónde se ve:** `src/pedidos/useValorDiferido.ts`, `src/pedidos/ConsultaPedidos.tsx`, `src/pedidos/BusquedaConcurrente.test.tsx`.

### D-05 Cursor por páginas al bajar, con lista virtual
- **Tema:** rendimiento
- **Contexto:** 50.000 pedidos, primeros en menos de 2 s, sin tareas de más de 200 ms, portátiles de 4 GB y canal compartido de 20 Mbps.
- **Alternativas consideradas:**
  - *Descargar los 50.000:* unos 45 MB; tarda decenas de segundos en el canal compartido y ocupa mucha memoria.
  - *Paginación numerada:* liviana, pero el contrato usa cursor (no permite saltar a la página N) y el enunciado pide «una sola lista».
  - *Pintar todas las filas cargadas sin virtualizar:* con unas miles de filas el DOM bloquea el hilo principal.
  - *react-window:* sirve, pero TanStack Virtual combina mejor con TanStack Query y no impone componentes.
- **Decisión:** `useInfiniteQuery` con `tamano=200` y TanStack Virtual con filas de alto fijo (44 px). Se pide la página siguiente cuando faltan 40 filas.
- **Por qué:** la primera página son unos 180 KB. En la medición, el primer resultado aparece en unos 360 ms y la lista con los 50.000 cargados se pinta en unos 14 ms con 25 filas en el DOM.
- **Consecuencias y trade-offs:** si se baja hasta el final se hacen 250 peticiones y la memoria crece (R-02). No se puede saltar a una posición arbitraria.
- **Dónde se ve:** `src/pedidos/TablaPedidos.tsx`, `src/pedidos/Rendimiento.test.tsx`.

### D-06 Ordenar en el servidor
- **Tema:** datos, rendimiento
- **Contexto:** ordenar por fecha de registro o valor a pagar sobre 50.000.
- **Alternativas consideradas:** *ordenar en el cliente* solo ordenaría lo ya cargado (resultado incorrecto); *ordenar en el servidor* usa el parámetro `orden` del contrato.
- **Decisión:** el selector cambia `orden` y la clave de la consulta.
- **Por qué:** es el único orden correcto sobre el total y no cuesta nada en el hilo principal.
- **Consecuencias y trade-offs:** cada cambio de orden hace una petición; la primera vista de cada orden queda en caché 1 min.
- **Dónde se ve:** `src/pedidos/ConsultaPedidos.tsx`; desempate estable por `id` en `src/mocks/apiSimulada.ts`.

### D-07 Tabla con roles ARIA y no `<table>` nativa
- **Tema:** diseño, accesibilidad
- **Contexto:** la virtualización posiciona las filas con `transform`, y eso no funciona con `<tr>`.
- **Alternativas consideradas:**
  - *`<table>` nativa con relleno arriba y abajo:* funciona, pero es frágil entre navegadores.
  - *`div` con `role="table"`, `row` y `cell`, más `aria-rowcount` y `aria-rowindex`:* el lector de pantalla anuncia «fila 1.234 de 50.001».
- **Decisión:** roles ARIA con `aria-rowcount` igual al total del servidor. Las filas se miden (`measureElement`) con alto mínimo de 44 px, y el encabezado es `sticky` dentro del mismo contenedor de scroll, así resisten el zoom de texto y el espaciado (WCAG 1.4.4 y 1.4.12) y las columnas no se desalinean.
- **Por qué:** mantiene la semántica de tabla para lectores de pantalla con 25 filas en el DOM.
- **Consecuencias y trade-offs:** las celdas llevan estilos en línea solo para posicionar (lo exige la virtualización).
- **Dónde se ve:** `src/pedidos/TablaPedidos.tsx`.

### D-08 La acción de cada fila nombra el pedido y la asesora
- **Tema:** diseño, seguridad
- **Contexto:** en el incidente la agente hizo clic en «la fila 2» sin ver de quién era.
- **Alternativas consideradas:**
  - *Toda la fila es un enlace:* cómodo con el ratón, pero fácil de equivocarse y poco claro con el teclado.
  - *Un botón por fila, solo en pedidos ENTREGADOS, con etiqueta completa.*
- **Decisión:** botón «Devolución» con `aria-label` «Solicitar devolución del pedido P-… de <nombre>», solo si el estado es ENTREGADO.
- **Por qué:** quien usa el teclado o un lector de pantalla oye exactamente qué va a abrir. El formulario repite la asesora y el documento enmascarado.
- **Consecuencias y trade-offs:** un clic más que hacer clic en la fila. Los pedidos no entregados no tienen acción, porque no admiten devolución.
- **Dónde se ve:** `src/pedidos/TablaPedidos.tsx`, `src/devolucion/PantallaDevolucion.tsx`.

### D-09 Sesión y borrador solo en memoria; reingreso en un diálogo encima del formulario
- **Tema:** seguridad
- **Contexto:** la sesión vence mientras la asesora busca documentos (unos 14 min por llamada). Hay que volver sin digitar otra vez, pero la Ley 1581 prohíbe dejar datos personales en el navegador, y el navegador lo comparten tres turnos.
- **Alternativas consideradas:**
  - *`localStorage` (v1):* sobrevive al vencimiento, pero deja documento y cuenta para el siguiente turno, y en el incidente restauró el pedido equivocado.
  - *`sessionStorage` cifrado:* la llave tendría que vivir en el mismo navegador, así que no protege de verdad, y sigue siendo almacenamiento.
  - *Volver a pedir los datos:* cumple la ley, pero no el requisito.
  - *Memoria de React + diálogo modal de reingreso que no desmonta la pantalla:* el borrador nunca toca el almacenamiento.
- **Decisión:**
  - token y borrador en memoria;
  - al vencer, se muestra un `alertdialog` y el resto de la app queda `inert` y **oculta** (`visibility: hidden`), así el documento y la cuenta no se ven detrás del diálogo;
  - al volver a ingresar, el foco regresa al control donde estaba la agente (WCAG 2.4.3);
  - si reingresa la misma agente, todo sigue igual; si es otra, se borra la caché, se vuelve a montar la pantalla y se regresa a la consulta, para que no herede el pedido de la llamada anterior.
- **Por qué:** es la única opción que cumple a la vez «no digitar otra vez» y «nada en el almacenamiento».
- **Consecuencias y trade-offs:**
  - si se recarga la página, se pierden la sesión y el borrador (R-14, aceptado);
  - con el ingreso simulado, cualquiera que escriba el mismo código recupera el borrador; con la identidad corporativa (D-11) eso exige la credencial de la agente.
- **Dónde se ve:** `src/sesion/ProveedorSesion.tsx`, `src/sesion/DialogoReingreso.tsx`, `src/App.tsx`, `src/estilos.css`, pruebas en `src/devolucion/PantallaDevolucion.test.tsx`.

### D-10 El servidor decide el vencimiento; el cliente además cierra la pantalla por inactividad
- **Tema:** seguridad, arquitectura
- **Contexto:** la sesión vence a los 10 min sin peticiones. Si la agente no hace ninguna petición, el `401` nunca llega y el formulario con la cuenta quedaría a la vista sin límite.
- **Alternativas consideradas:**
  - *Solo el temporizador del cliente:* puede desfasarse del servidor y crea dos fuentes de verdad.
  - *Solo el `401` del servidor:* una sola fuente de verdad, pero la pantalla queda abierta mientras no haya peticiones.
  - *Las dos:* el servidor decide si el token sirve; el cliente solo oculta la pantalla tras 10 min sin peticiones.
- **Decisión:** la tercera.
  - El cliente escucha cualquier `401` de consultas o mutaciones (suscripción a la caché de TanStack Query) y abre el reingreso.
  - Además, un temporizador de 10 min se reinicia con cada petición y abre el mismo reingreso.
- **Por qué:** el servidor sigue siendo la autoridad. El temporizador del cliente solo protege lo que se ve en pantalla. La API simulada guarda la hora de la última petición de cada token y responde `401 SESION_VENCIDA` después de 10 min.
- **Consecuencias y trade-offs:** si los relojes difieren, el cliente puede pedir el reingreso unos segundos antes que el servidor. Es inofensivo.
- **Dónde se ve:** `src/sesion/ProveedorSesion.tsx` (`useVencerPorInactividad`), `src/mocks/apiSimulada.ts`.

### D-11 Cómo entraría la identidad corporativa
- **Tema:** seguridad
- **Contexto:** la sesión es simulada; el enunciado pide explicar cómo entraría la identidad corporativa.
- **Alternativas consideradas:**
  - *Usuario y contraseña propios:* otra base de credenciales que proteger.
  - *OIDC con el proveedor corporativo (por ejemplo Microsoft Entra ID), Authorization Code + PKCE con MSAL:* inicio de sesión único y MFA.
  - *BFF con cookie `HttpOnly`:* el token nunca llega al JavaScript; es lo más seguro, pero exige un servidor intermedio que hoy no existe.
- **Decisión:** OIDC con Authorization Code + PKCE y tokens de acceso cortos **en memoria** (`cacheLocation: 'memoryStorage'`). La API valida el token y saca de él el código de agente. Si se aprueba un BFF, se migra a cookie `HttpOnly`.
- **Por qué:** cada agente entra con su cuenta (resuelve R-04) y la API no confía en lo que diga el cliente.
- **Consecuencias y trade-offs:** solo hay que reemplazar `crearTokenSimulado` e `ingresar` en `ProveedorSesion`; el resto ya usa `useToken()`.
- **Dónde se ve:** `src/sesion/ProveedorSesion.tsx`.

### D-12 `Idempotency-Key` atada al contenido de la solicitud
- **Tema:** datos, seguridad
- **Contexto:** «la solicitud no se registra dos veces». La misma clave devuelve la respuesta original, aunque cambie el cuerpo.
- **Alternativas consideradas:**
  - *Clave nueva por clic:* un reintento después de un 503 o un corte crearía otra devolución.
  - *Una clave fija por borrador:* si la agente corrige la cuenta después de un 503, la API devolvería la respuesta de la solicitud anterior, que no corresponde a lo que se ve.
  - *Clave atada al cuerpo exacto:* se reusa solo si se reenvía exactamente lo mismo, y se renueva si cambia el cuerpo o si la respuesta fue definitiva (400, 404, 409, 422).
- **Decisión:** la tercera, más el botón deshabilitado mientras se envía y la protección contra el doble clic.
- **Por qué:** si no se sabe si se registró, reenviar lo mismo usa la misma clave y la API deduplica. Si la agente cambió algo, es otra solicitud.
- **Consecuencias y trade-offs:** si el navegador se cierra a mitad del envío, la clave se pierde (R-05).
- **Dónde se ve:** `src/devolucion/useRegistrarDevolucion.ts`. Hay dos pruebas: el reenvío idéntico después de un 503 usa la misma clave, y el reenvío con la cuenta corregida usa otra.

### D-13 Validación del formato en funciones puras; las reglas de negocio las decide la API
- **Tema:** arquitectura
- **Contexto:** hay campos con rangos (documento CC de 6 a 10 dígitos, CE de 6 a 12, cuenta de 6 a 17, de 1 a 10 líneas, cantidad hasta la pedida) y reglas de negocio (8 días, titular).
- **Alternativas consideradas:**
  - *Validar solo en la API:* la agente espera un viaje de red por cada error de formato.
  - *Librería de esquemas (zod) + react-hook-form:* potente, pero son dos dependencias para unos 10 campos.
  - *Funciones puras propias, sin dependencias y probadas:* las usa el formulario y también la API simulada.
  - *Calcular en el cliente los 8 días o comparar el documento:* duplica reglas que son de la API.
- **Decisión:** `validarSolicitud` valida el formato del contrato; los 8 días (`409`) y el titular (`422`) los decide la API y el front los muestra.
- **Por qué:** respuesta inmediata en errores de formato, una sola fuente de verdad para las reglas de negocio y nada que se desincronice si cambia la política.
- **Consecuencias y trade-offs:** la regla de formato existe en front y back (R-07); los `400` de la API se muestran en el campo que indican.
- **Tipos:** el borrador admite campos vacíos (`Banco | ''`). `validarSolicitud` devuelve `{ valida: true, solicitud }` con el tipo del contrato solo después de comprobar que está completa, sin conversiones con `as`.
- **Dónde se ve:** `src/dominio/validacionDevolucion.ts`, `src/dominio/borradorDevolucion.ts`.

### D-14 Errores: resumen con enlaces y error junto a cada campo
- **Tema:** diseño, accesibilidad
- **Contexto:** «los errores indican qué campo corregir» y WCAG 2.2 AA (3.3.1, 3.3.3 y 4.1.3).
- **Alternativas consideradas:**
  - *Avisos flotantes:* desaparecen y el lector de pantalla no llega al campo.
  - *Solo error en línea:* con el teclado no se ve cuál falló.
  - *Resumen + error en línea:* el patrón de los formularios del gobierno británico (GOV.UK).
- **Decisión:** al enviar con errores, el foco va al resumen (`role="group"` con título). Cada error enlaza a su campo, que tiene `aria-invalid` y `aria-describedby` con el mensaje. Los mensajes dicen cómo corregir («Escriba el documento con 6 a 10 dígitos, sin puntos ni espacios»).
- **Por qué:** la agente atiende con la asesora en la línea; necesita saber en un vistazo qué corregir sin recorrer el formulario.
- **Consecuencias y trade-offs:** el formulario crece al mostrar el resumen. Si la API señala un campo que no está en el formulario, se muestra un mensaje general en lugar de ubicarlo en un campo equivocado.
- **Dónde se ve:** `src/devolucion/FormularioDevolucion.tsx`, `src/devolucion/MensajeError.tsx`.

### D-15 Protección de los datos personales (Ley 1581)
- **Tema:** seguridad
- **Contexto:** la ley prohíbe que los datos de las asesoras queden en el almacenamiento, la caché o el autocompletado del navegador, que comparten tres turnos. El cliente nunca debe recibir el documento completo.
- **Alternativas consideradas:**
  - *Enmascarar la cuenta mientras se escribe (`type="password"`):* el navegador ofrecería guardarla como contraseña, y la agente necesita verla para confirmarla con la asesora.
  - *Cifrar lo que se guarda:* la llave quedaría en el mismo navegador.
  - *No guardar nada fuera de la memoria y cerrar cada salida al navegador.*
- **Decisión:**
  - nada en `localStorage`, `sessionStorage` ni cookies; una prueba lo verifica después de digitar y de vencer la sesión. IndexedDB no se usa en ninguna parte del código;
  - `autocomplete="off"`, sin corrector ni mayúsculas automáticas en documento y cuenta;
  - `fetch` con `cache: 'no-store'` y la API simulada responde `Cache-Control: no-store`, para que ninguna respuesta quede en la caché HTTP;
  - el documento completo nunca llega del servidor: solo `documento_asesora` enmascarado. La API simulada, que tiene los documentos completos para validar el titular, **no entra en el build de producción** (`VITE_API_SIMULADA=false`; se verificó que el build no contiene ningún documento);
  - al radicar, se vacían el borrador y la mutación (`registro.reset()`), así el documento y la cuenta no siguen en memoria;
  - «Cerrar sesión» borra la caché de consultas y el borrador.
- **Por qué:** cada una cierra una salida concreta al navegador; ninguna depende de que la agente recuerde hacer algo.
- **Consecuencias y trade-offs:** `autocomplete="off"` no es una garantía absoluta (R-03).
- **Dónde se ve:** `src/devolucion/CamposAbono.tsx`, `src/api/cliente.ts`, `src/main.tsx`, `src/devolucion/FormularioDevolucion.tsx`.

### D-16 Fechas siempre en hora de Colombia
- **Tema:** datos
- **Contexto:** `registrado_en` es un instante UTC; `fecha_entrega` es una fecha civil sin hora; los equipos pueden tener otra zona horaria.
- **Alternativas consideradas:**
  - *`toLocaleString()` del equipo:* muestra la hora del equipo.
  - *dayjs o date-fns-tz:* otra dependencia.
  - *`Intl.DateTimeFormat` con `timeZone: 'America/Bogota'`:* nativo en los 3 navegadores.
- **Decisión:** `Intl` con `America/Bogota` para los instantes, y la fecha civil interpretada en UTC para que no se corra de día.
- **Por qué:** P-1712088 (`2026-11-13T03:20Z`) es el 12 de noviembre a las 22:20 en Colombia; con la zona del equipo podría verse como el 13. Las pruebas corren con `TZ=Asia/Tokyo` para demostrarlo.
- **Consecuencias y trade-offs:** el formato depende de los datos de idioma del navegador (`es-CO`); por eso las pruebas buscan el texto completo de cada fecha.
- **Dónde se ve:** `src/dominio/formato.ts`, `vite.config.ts`, `src/pedidos/ConsultaPedidos.test.tsx`.

### D-17 Reintentos limitados y respetando `Retry-After`
- **Tema:** operación
- **Contexto:** al inicio de turno 25 puestos consultan a la vez y la API puede responder `503` con `Retry-After`.
- **Alternativas consideradas:**
  - *Reintentos infinitos:* tormenta sobre una API caída.
  - *Ningún reintento:* la agente ve errores pasajeros.
  - *Pocos reintentos, solo en errores temporales, con la espera que pide el servidor.*
- **Decisión:** las consultas se reintentan como máximo 2 veces, solo ante 5xx o errores de red, esperando `Retry-After` (o 1 y 2 s). Nunca ante 4xx. Las mutaciones no se reintentan solas: la agente decide. Si no llega `Retry-After`, la pantalla no inventa un número de segundos.
- **Por qué:** protege a la API en el pico del cambio de turno sin castigar a la agente por un error de un segundo.
- **Consecuencias y trade-offs:** un 503 largo deja a la agente esperando unos segundos antes de ver el error.
- **Dónde se ve:** `src/Proveedores.tsx`, `src/pedidos/ConsultaPedidos.tsx`.

### D-18 Catálogo de pantallas sin librería de rutas
- **Tema:** arquitectura
- **Contexto:** 2 pantallas hoy y 1 más en la próxima campaña. La guía debe permitir que un junior la agregue sin ayuda.
- **Alternativas consideradas:**
  - *React Router o TanStack Router:* URLs y botón atrás, pero otra dependencia y, como la sesión vive en memoria, recargar una URL igual pide ingresar de nuevo.
  - *Catálogo propio tipado (`Ruta` + `MENU` + `switch` exhaustivo):* un solo archivo que registrar.
- **Decisión:** `src/pantallas.tsx` como única fuente de las pantallas. Si falta un caso, TypeScript no compila.
- **Por qué:** con 3 pantallas, un archivo con tipos es más simple de explicar a un junior que configurar un router.
- **Consecuencias y trade-offs:** sin URLs ni historial. La navegación guarda ids (`pedidoId`), no objetos. Si se necesitan enlaces directos, se migra a TanStack Router sin tocar las pantallas.
- **Dónde se ve:** `src/pantallas.tsx`, `GUIA-EXTENSION.md`.

### D-19 Textos en un catálogo único
- **Tema:** mantenibilidad
- **Contexto:** todo texto visible (también `aria-label` y errores) debe poder revisarse y cambiarse sin buscar en los componentes.
- **Alternativas consideradas:**
  - *i18next:* pensado para varios idiomas, y hoy hay uno solo.
  - *Textos dentro de los componentes:* difíciles de revisar y de cambiar.
- **Decisión:** `src/textos.ts`, tipado, con los nombres de estados, motivos, bancos y órdenes amarrados a los tipos del contrato (`satisfies Record<…>`): si la API agrega un motivo, no compila hasta darle texto.
- **Por qué:** una sola fuente, sin dependencias, y el compilador avisa si falta un texto.
- **Consecuencias y trade-offs:** los mensajes de validación viven junto a sus reglas (`MENSAJES_VALIDACION`), porque los usa también la API simulada. Si llega un segundo idioma, se migra a i18next.
- **Dónde se ve:** `src/textos.ts`, `src/dominio/validacionDevolucion.ts`.

### D-20 Estrategia de pruebas
- **Tema:** pruebas
- **Contexto:** se piden pruebas automáticas con un solo comando, una revisión automática de accesibilidad y una medición de rendimiento de la vista con más registros.
- **Alternativas consideradas:**
  - *Playwright de punta a punta en los 3 navegadores:* es lo ideal para la compatibilidad, pero descargar los navegadores y escribir los flujos no cabía en 2 horas.
  - *Pruebas unitarias de funciones sueltas:* no prueban lo que ve la agente.
  - *Vitest + Testing Library + la misma API simulada (MSW):* pruebas de componentes que recorren la app como la agente, por rol y etiqueta.
- **Decisión:** Vitest + Testing Library + MSW + axe-core, todo con `npm test`. Los archivos corren en serie para que las mediciones de tiempo sean estables.
- **Por qué:** prueban el comportamiento que importa al negocio con la misma API simulada que usa la app.
- **Consecuencias y trade-offs:** jsdom no pinta: no mide contraste, desplazamiento real ni tareas largas del navegador.
- **Qué probé (42 pruebas):**
  - consulta: los 6 pedidos de 4.1 como los ve la agente, fila por fila (montos, estado, hora de registro en Colombia con el equipo en Tokio, fecha de entrega, «Sin ruta»), búsqueda por código y nombre, vacío, carga, 503 con reintento, error genérico y axe;
  - búsquedas concurrentes: una respuesta tardía no reemplaza la lista (el incidente), y una sola petición por búsqueda;
  - formulario: cabecera con el documento enmascarado, ayudas de venta no seleccionables, radicación correcta, errores por campo con foco en el resumen, `422` con los datos del incidente, `409` fuera de los 8 días, errores `400` de la API mostrados en su campo (o en un mensaje general si el campo no existe en el formulario), sesión vencida con la misma agente (conserva, devuelve el foco y no usa almacenamiento ni cookies), con otra agente (descarta y vuelve a la consulta) y por inactividad, idempotencia con reenvío idéntico y con cuenta corregida, `autocomplete="off"` y axe con y sin errores;
  - configuración: la campaña se lee del ambiente y la app falla con un mensaje claro si falta;
  - rendimiento: primeros pedidos en menos de 2 s con 50.000 (unos 360 ms), lista con 50.000 cargados en menos de 200 ms (unos 14 ms y 25 filas en el DOM), API simulada ordenando y buscando en menos de 200 ms (unos 35 a 45 ms), y recorrido de las 250 páginas por cursor sin repetidos y en orden.
- **Qué probé a mano:** el flujo completo (búsqueda, devolución radicada y rechazo por titular) en Chrome, Edge y Firefox, y la tabla con zoom solo de texto al 200 % en Firefox (WCAG 1.4.4).
- **Qué no probé y por qué:**
  - pruebas automáticas en navegadores reales (Playwright): no cabía en el tiempo;
  - contraste en el navegador real: axe en jsdom no lo calcula; se verificó con la fórmula de WCAG sobre los colores del CSS (D-22);
  - tareas largas al desplazarse en el navegador real, con la CPU 4× más lenta;
  - lector de pantalla real (NVDA);
  - la API real (no existe).
- **Dónde se ve:** `src/**/*.test.ts*`, `src/pruebas/`.

### D-21 Datos sintéticos deterministas
- **Tema:** datos, pruebas
- **Contexto:** la API simulada debe servir 50.000 pedidos, y las pruebas deben dar siempre el mismo resultado.
- **Alternativas consideradas:**
  - *Datos aleatorios en cada arranque:* pruebas inestables.
  - *Un JSON de 45 MB en el repo:* pesado y difícil de revisar.
  - *Generador con semilla fija.*
- **Decisión:** los 6 pedidos de 4.1 más 49.994 generados con una semilla fija; las rutas por municipio siguen la programación de C-17. En el navegador la simulación responde con 250 ms de latencia y admite `?escenario=no-disponible` para ver el 503.
- **Por qué:** mismos datos en cada ejecución, sin archivos pesados, y con los casos del enunciado exactos.
- **Consecuencias y trade-offs:** los nombres generados se repiten mucho; no sirven para probar el buscador con nombres reales.
- **Dónde se ve:** `src/mocks/datos.ts`, `src/mocks/navegador.ts`.

### D-22 CSS propio con variables, sin librería de componentes
- **Tema:** diseño
- **Contexto:** no hay sistema de diseño dado y no se pide alta fidelidad.
- **Alternativas consideradas:**
  - *MUI o Fluent UI:* accesibles, pero pesados para equipos de 4 GB y un canal de 20 Mbps.
  - *Tailwind:* otro paso de build.
  - *CSS plano con variables de color.*
- **Decisión:** un solo `estilos.css` con variables de color de contraste AA, foco visible de 3 px en color oscuro y casillas de 24 × 24 px (WCAG 2.5.8); la tabla cabe en 1366 × 768.
- **Por qué:** cero dependencias y un archivo pequeño para 2 pantallas.
- **Verificación del contraste (calculada con la fórmula de WCAG, porque axe en jsdom no la mide):** texto secundario 7,9:1, color primario 6,7:1, error 5,7:1 y foco 16:1. El foco era naranja (2,05:1, por debajo del 3:1 que pide 1.4.11) y se cambió.
- **Consecuencias y trade-offs:** con muchas pantallas, un solo archivo crece desordenado; el siguiente paso sería CSS por componente (CSS Modules).
- **Dónde se ve:** `src/estilos.css`.

### D-23 Lo que decidí no hacer
- **Tema:** proceso
- **Contexto:** con 2 horas había que elegir qué no construir, y el enunciado excluye back real, despliegue, SSO y pantallas extra.
- **Alternativas consideradas:** construir más funciones a medias, o menos funciones completas y documentadas.
- **Decisión:**
  - No hice back real, SSO real, despliegue, más endpoints ni más pantallas.
  - No guardo el borrador en ningún almacenamiento, aunque sería «más cómodo» (D-09).
  - No comparo en el front los últimos 4 dígitos del documento con el enmascarado: es una regla del back (`422`). El front muestra el enmascarado para que la agente lo confirme con la asesora.
  - No calculo la ventana de 8 días en el front (D-13).
  - No uso `placeholderData` en la búsqueda (D-04).
  - No agregué Playwright, router ni i18next (D-18, D-19, D-20).
- **Por qué:** menos funciones, pero completas, probadas y explicadas.
- **Consecuencias y trade-offs:** quedan pendientes en «Si tuviera más tiempo».
- **Dónde se ve:** este documento.

### D-24 Proceso: commits pequeños y uso de IA
- **Tema:** proceso
- **Contexto:** el enunciado revisa la historia de commits y permite usar IA.
- **Alternativas consideradas:**
  - *Un commit por parte:* simple, pero no deja ver el orden ni separar los arreglos.
  - *Un commit por paso con el formato `tipo(ámbito): resultado`.*
- **Decisión:** la segunda. La historia cuenta el orden: base → API → simulación → sesión → consulta → formulario → rendimiento → documentos → arreglos de la revisión.
- **Por qué:** cada commit se puede revisar y revertir solo.
- **Consecuencias y trade-offs:** trabajé por bloques y al cerrar cada uno separé los cambios por tema, por eso algunos commits tienen la misma hora. Usé un asistente de IA para acelerar la escritura y para una revisión independiente. Las decisiones, los supuestos y el análisis del incidente los revisé y los puedo defender.
- **Dónde se ve:** `git log`.

### D-25 Código en español, con los nombres del contrato y del negocio
- **Tema:** mantenibilidad
- **Contexto:** el enunciado no exige un idioma para el código. El contrato de la API usa campos en español (`pedido`, `asesora`, `valor_a_pagar`, `fecha_entrega`), el glosario define el negocio en español y las usuarias son agentes de Itagüí.
- **Alternativas consideradas:**
  - *Código en inglés y textos de pantalla en español:* es lo más común en proyectos internacionales, pero obliga a traducir cada campo del contrato (`valor_a_pagar` → `amountDue`) y a mantener esa traducción, con riesgo de errores.
  - *Código en español con los mismos nombres del contrato y del glosario:* una sola palabra para cada concepto, del negocio a la API y al código.
- **Decisión:** identificadores, pruebas, textos y documentos en español. Los tipos del contrato conservan los nombres exactos de la API, en `snake_case`.
- **Por qué:** es el lenguaje ubicuo de Domain-Driven Design: negocio, API y código usan las mismas palabras (asesora, agente, abono, campaña). La respuesta de la API se usa tal cual, sin una capa de traducción.
- **Consecuencias y trade-offs:** el código mezcla los nombres en inglés de React y del navegador (`useState`, `fetch`) con los nombres propios en español. A un desarrollador que no hable español le costaría más entrar al proyecto.
- **Dónde se ve:** `src/api/contrato.ts`, `src/textos.ts`, todo `src/`.

### D-26 La campaña sale de la configuración del ambiente
- **Tema:** operación, mantenibilidad
- **Contexto:** cada campaña dura tres semanas. Si `C-17` estuviera escrita en el código, habría que cambiar código y volver a desplegar al empezar C-18.
- **Alternativas consideradas:**
  - *Escribirla en el código:* lo más simple, pero obliga a un despliegue cada tres semanas.
  - *Calcularla en el cliente a partir de la fecha* (lunes a domingo de la tercera semana): duplica una regla de negocio que es de la empresa, y un error de reloj del equipo mostraría otra campaña.
  - *Pedirle a la API un endpoint de campaña vigente:* es lo ideal, pero hoy no existe y el enunciado no permite inventar endpoints.
  - *Variable de ambiente `VITE_CAMPANA`:* se cambia en la configuración del despliegue, sin tocar el código.
- **Decisión:** `VITE_CAMPANA` en `.env.development`, `.env.production` y `.env.test` (sin secretos, por eso se suben al repo). Si falta o no tiene el formato `C-NN`, la app no arranca y dice el motivo; no hay un valor por defecto silencioso.
- **Por qué:** un solo lugar para el dato y un error visible si falta la configuración.
- **Consecuencias y trade-offs:** el cambio de campaña requiere volver a generar el build (Vite incrusta la variable al compilar). Cuando la API ofrezca la campaña vigente, se reemplaza `CONFIGURACION.campana` por esa consulta.
- **Dónde se ve:** `src/configuracion.ts`, `src/configuracion.test.ts`, `.env.*`.

### D-27 La API simulada reusa la validación de formato del cliente
- **Tema:** pruebas
- **Contexto:** la API simulada debe responder `400` con la lista de errores, como lo hará la API real.
- **Alternativas consideradas:**
  - *Escribir otra validación independiente en la simulación:* si el cliente tuviera un error de validación, la simulación lo detectaría. Pero son dos copias de las mismas reglas que mantener.
  - *Reusar `validarSolicitud` del cliente:* una sola copia, y menos tiempo.
- **Decisión:** la simulación reusa `validarSolicitud`.
- **Por qué:** con 2 horas, prioricé el flujo completo. La regla de formato la define el contrato, y las dos copias dirían lo mismo.
- **Consecuencias y trade-offs:** **punto ciego aceptado:** si `validarSolicitud` tuviera un error, la simulación estaría de acuerdo con el cliente y las pruebas no lo verían. Lo compensan las pruebas que fuerzan respuestas `400` propias de la API (`servidorApi.use`). La verificación real llega con las pruebas de contrato contra la API del otro equipo (R-06).
- **Dónde se ve:** `src/mocks/apiSimulada.ts` (`radicar`), `src/dominio/validacionDevolucion.ts`.

## Lo que dejé fuera y por qué

- **Pruebas en navegadores reales (Playwright en Chrome, Edge y Firefox):** el tiempo de descarga e instalación no cabía. La compatibilidad se cuidó usando solo APIs estándar con soporte en los 3 (`Intl`, `inert`, `crypto.randomUUID`, `AbortController`).
- **Medición de tareas largas en el navegador real:** se midió en jsdom; falta el panel de rendimiento de Edge con CPU reducida (R-11).
- **`maxPages` para limitar la memoria al recorrer los 50.000** (R-02).
- **Aviso previo antes de que venza la sesión:** hoy la pantalla se oculta a los 10 min sin peticiones, sin aviso un minuto antes (D-10).

## Si tuviera más tiempo

1. Playwright con `@axe-core/playwright` en Chrome, Edge y Firefox, a 1366 × 768: flujo completo, contraste y medición de tareas largas con `PerformanceObserver('longtask')`.
2. `maxPages` en la lista y una prueba de memoria al recorrer las 250 páginas (R-02).
3. Pruebas de contrato contra el OpenAPI del equipo de la API (R-06).
4. Aviso de cortesía «su sesión vencerá en 1 minuto».
5. Pedirle a la API el campo `devolvible_hasta`, `Content-Encoding: gzip` y confirmar si el buscador debe distinguir la ñ (R-01, R-08, R-17).
