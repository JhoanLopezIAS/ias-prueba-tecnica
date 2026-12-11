# Prueba técnica — Desarrollador de Software (front-end) — DS-FE-20261119-fm9l

## 1. Antes de empezar

- Tienes 120 minutos desde que abres este documento. Registra en DECISIONES.md la hora de inicio, la hora en que terminaste la Parte 1 y la hora de fin.
- Lee todo el enunciado antes de empezar. Las tres partes son obligatorias.
- Tiempo sugerido: Parte 1 30 min · Parte 2 25 min · Parte 3 20 min · DECISIONES.md 12 min.
- Si el tiempo no alcanza, trabaja en este orden: Parte 1, Parte 2, Parte 3. Entrega lo que tengas y explica en DECISIONES.md qué faltó y cómo lo resolverías.
- No se espera: back-end real; diseño visual propio de alta fidelidad; despliegue en la nube; integración con proveedores reales de autenticación; más endpoints, pantallas o entidades de los indicados.
- Si algo es ambiguo, no preguntes: decide, documenta el supuesto en DECISIONES.md y sigue.
- Se valora la solución más adecuada para el contexto descrito: rendimiento, seguridad, mantenibilidad y buenas prácticas. Que funcione no basta.

## 2. Contexto de negocio

Nativa Hogar S. A. S. vende productos de cuidado personal y hogar por catálogo en Antioquia y el Eje Cafetero: 26.000 asesoras independientes le compran y revenden. Cada campaña dura tres semanas; C-17 va del 9 al 29 de noviembre de 2026.

El centro de atención de Itagüí atiende por teléfono a las asesoras: 75 agentes en tres turnos comparten 25 puestos. Casi todas las llamadas preguntan qué día llega el pedido o piden devoluciones; lo devuelto se abona a una cuenta bancaria de la asesora.

La consola actual (v1) es lenta y el 17 de noviembre registró una devolución en el pedido de otra asesora. Otro equipo construye la API; IAS, la aplicación cliente.

## 3. Objetivo

Construir la aplicación cliente con la consulta de pedidos y la solicitud de devolución, contra una API simulada; analizar el incidente del 17 de noviembre, registrar los riesgos técnicos y dejarla lista para que otro desarrollador la extienda.

## 4. Datos iniciales y glosario

Estos son los únicos insumos de la prueba. No necesitas buscar información externa.

### 4.1 Datos de ejemplo

Datos sintéticos. Fechas y horas de Colombia salvo donde el contrato indique UTC.

Pedidos de C-17 (extracto de la respuesta de la lista):

| Pedido | Asesora | Nombre | Municipio | Estado | Valor a pagar | registrado_en | fecha_entrega |
|---|---|---|---|---|---|---|---|
| P-1708812 | AS-50211 | Luz Dary Ospina Gómez | Rionegro | ENTREGADO | 306.160 | 2026-11-09T14:05:00Z | 2026-11-13 |
| P-1709377 | AS-50237 | Gloria Patricia Arango Mejía | Marinilla | ENTREGADO | 114.275 | 2026-11-10T16:32:00Z | 2026-11-13 |
| P-1711530 | AS-48790 | María Camila Peña Ríos | Pereira | EN_RUTA | 138.540 | 2026-11-12T22:47:00Z | 2026-11-20 |
| P-1712088 | AS-51902 | Yurany Cardona Henao | Manizales | ENTREGADO | 73.350 | 2026-11-13T03:20:00Z | 2026-11-18 |
| P-1713350 | AS-49015 | Ana Lucía Pena Villa | Armenia | EN_RUTA | 212.000 | 2026-11-15T19:02:00Z | 2026-11-24 |
| P-1714456 | AS-50211 | Luz Dary Ospina Gómez | Rionegro | REGISTRADO | 161.850 | 2026-11-18T01:15:00Z | null |

Programación de rutas de la transportadora para C-17:

| Municipio | Día de entrega |
|---|---|
| Rionegro y Marinilla | viernes 13 de noviembre |
| Manizales | miércoles 18 de noviembre |
| Pereira | viernes 20 de noviembre |
| Armenia | martes 24 de noviembre |

Líneas de los pedidos entregados:

| Pedido | Producto | Descripción | Cantidad | Precio de catálogo | Devolvible |
|---|---|---|---|---|---|
| P-1708812 | 10452 | Perfume Brisa 50 ml | 2 | 89.900 | Sí |
| P-1708812 | 30777 | Set de ollas antiadherentes 5 piezas | 1 | 249.000 | Sí |
| P-1708812 | 90001 | Catálogo C-18 (ayuda de venta) | 1 | 6.000 | No |
| P-1709377 | 10452 | Perfume Brisa 50 ml | 1 | 89.900 | Sí |
| P-1709377 | 41120 | Labial mate Coral | 2 | 24.900 | Sí |
| P-1709377 | 90015 | Bolsas de entrega x 20 (ayuda de venta) | 1 | 9.500 | No |
| P-1712088 | 20318 | Crema corporal Avena 400 ml | 2 | 32.450 | Sí |
| P-1712088 | 41120 | Labial mate Coral | 1 | 24.900 | Sí |

Datos que dictan las asesoras en la llamada (para la API simulada):

| Asesora | Documento | Documento enmascarado | Banco | Tipo de cuenta | Número de cuenta |
|---|---|---|---|---|---|
| AS-50211 | CC 43874521 | XXXX4521 | BANCOLOMBIA | AHORROS | 00412387650 |
| AS-50237 | CC 32110938 | XXXX0938 | DAVIVIENDA | AHORROS | 488200917345 |
| AS-51902 | CC 1053806617 | XXXX6617 | BOGOTA | CORRIENTE | 0071203398 |

Operación: al 19 de noviembre C-17 tiene 50.000 pedidos; en la respuesta de la lista cada pedido ocupa en promedio 0,9 KB. Al empezar cada turno (6:00, 14:00 y 22:00) las 25 agentes abren la consulta casi al mismo tiempo. Una llamada de devolución dura en promedio 14 minutos; mientras la asesora busca la factura y el certificado bancario, la agente espera sin usar la consola. La v1 busca con cada tecla y guarda el borrador de la devolución en el almacenamiento local del navegador para no perderlo cuando vence la sesión.

Registros de la v1 del 17 y 18 de noviembre (40 líneas, hora de Colombia):

```text
2026-11-17 10:12:40.105 web-14  INFO  inicio de sesión agente=AG-112 puesto=14 version=1.4.2 navegador=Edge 130
2026-11-17 10:12:42.210 api     GET /api/v1/pedidos?campana=C-17&tamano=200 200 dur=640ms resultados=200 cache=MISS
2026-11-17 10:12:42.380 web-14  INFO  lista actualizada req=14-200 filas=200
2026-11-17 10:13:00.000 api     METRICAS cpu=41% mem=55% p95_get_pedidos=620ms errores_5xx=0
2026-11-17 10:13:20.512 tel     INFO  llamada=LL-77031 entrante agente=AG-112
2026-11-17 10:13:52.004 web-07  INFO  busqueda req=7-118 q="AS-48790"
2026-11-17 10:13:52.331 api     GET /api/v1/pedidos?campana=C-17&q=AS-48790 200 dur=290ms resultados=1 primero=P-1711530 cache=MISS
2026-11-17 10:14:03.101 web-14  INFO  busqueda req=14-201 q="AS-5"
2026-11-17 10:14:03.402 web-14  INFO  busqueda req=14-202 q="AS-50"
2026-11-17 10:14:03.655 web-14  INFO  busqueda req=14-203 q="AS-502"
2026-11-17 10:14:03.890 web-14  INFO  busqueda req=14-204 q="AS-5021"
2026-11-17 10:14:04.120 web-14  INFO  busqueda req=14-205 q="AS-50211"
2026-11-17 10:14:04.470 api     GET /api/v1/pedidos?campana=C-17&q=AS-50211 200 dur=340ms resultados=1 primero=P-1708812 cache=MISS
2026-11-17 10:14:04.476 web-14  INFO  lista actualizada req=14-205 filas=1
2026-11-17 10:14:04.512 api     GET /api/v1/pedidos?campana=C-17&q=AS-5021 200 dur=610ms resultados=14 cache=MISS
2026-11-17 10:14:04.519 web-14  INFO  lista actualizada req=14-204 filas=14
2026-11-17 10:14:05.236 api     GET /api/v1/pedidos?campana=C-17&q=AS-5 200 dur=2120ms resultados=200 cache=MISS
2026-11-17 10:14:05.240 web-14  INFO  lista actualizada req=14-201 filas=200
2026-11-17 10:14:05.405 api     GET /api/v1/pedidos?campana=C-17&q=AS-50 200 dur=1990ms resultados=200 cache=MISS
2026-11-17 10:14:05.410 web-14  INFO  lista actualizada req=14-202 filas=200
2026-11-17 10:14:05.861 api     GET /api/v1/pedidos?campana=C-17&q=AS-502 200 dur=2190ms resultados=128 cache=MISS
2026-11-17 10:14:05.866 web-14  INFO  lista actualizada req=14-203 filas=128
2026-11-17 10:14:06.002 web-14  DEBUG campo_busqueda valor="AS-50211"
2026-11-17 10:14:09.733 web-14  INFO  clic fila=2 pedido=P-1709377 asesora=AS-50237
2026-11-17 10:14:09.951 api     GET /api/v1/pedidos/P-1709377 200 dur=180ms cache=MISS
2026-11-17 10:14:10.002 web-14  INFO  formulario de devolución abierto pedido=P-1709377 lineas=3
2026-11-17 10:18:00.000 api     METRICAS cpu=44% mem=56% p95_get_pedidos=640ms errores_5xx=0
2026-11-17 10:22:31.448 web-14  WARN  sesión vencida por inactividad agente=AG-112
2026-11-17 10:22:58.120 web-14  INFO  inicio de sesión agente=AG-112 puesto=14
2026-11-17 10:22:58.390 web-14  INFO  borrador restaurado desde almacenamiento local pedido=P-1709377 campos=9
2026-11-17 10:25:47.903 api     POST /api/v1/pedidos/P-1709377/devoluciones 201 dur=420ms id=DV-88120 asesora=AS-50237 documento=XXXX4521 abono=XXXX7650 verificacion_titular=no_implementada
2026-11-17 10:25:48.010 web-14  INFO  devolución registrada id=DV-88120
2026-11-17 10:26:30.215 tel     INFO  llamada=LL-77031 finalizada agente=AG-112 dur=13m10s
2026-11-17 10:30:00.000 proxy   INFO  cache de /api/v1/pedidos* deshabilitada desde 2026-10-01
2026-11-17 11:02:14.660 web-21  INFO  busqueda req=21-044 q="Peña"
2026-11-17 11:02:14.990 api     GET /api/v1/pedidos?campana=C-17&q=Pe%C3%B1a 200 dur=310ms resultados=37 cache=MISS
2026-11-18 08:05:00.000 abonos  WARN  lote=AB-1118 DV-88120 retenido: la cuenta XXXX7650 no es de la asesora del pedido (AS-50237)
2026-11-18 15:40:12.000 soporte RECLAMO AS-50211 no ha recibido el abono del perfume Brisa; la agente le confirmó el registro
2026-11-18 16:05:03.000 soporte HIPOTESIS supervisor: la agente eligió mal la fila; agente: la lista solo mostraba pedidos de AS-50211
2026-11-18 16:20:55.000 api     CONSULTA q=AS-50211 campana=C-17 resultados=2 [P-1708812, P-1714456]
```

### 4.2 Contrato de API o sistema bajo prueba

Cada petición lleva el token de la sesión (Authorization: Bearer). Solo existen estos tres endpoints. Montos en pesos enteros.

```text
GET /api/v1/pedidos?campana=C-17&q=&orden=registrado_en_desc&cursor=&tamano=200
  q       opcional: código de asesora (o su inicio) o parte de su nombre
  orden   registrado_en_desc (por defecto) | registrado_en_asc | valor_a_pagar_desc | valor_a_pagar_asc
  cursor  el siguiente_cursor de la respuesta anterior; vacío para la primera página
  tamano  de 1 a 200
200: { "items": [ PedidoResumen ], "total": 50000, "siguiente_cursor": "c2Vn..." | null }
401: { "codigo": "SESION_VENCIDA" }
503: { "codigo": "NO_DISPONIBLE" }   con cabecera Retry-After (segundos)

PedidoResumen:
{
  "id": "P-1711530",
  "asesora": "AS-48790",
  "nombre_asesora": "María Camila Peña Ríos",
  "municipio": "Pereira",
  "estado": "EN_RUTA",                       REGISTRADO | EN_RUTA | ENTREGADO
  "valor_a_pagar": 138540,
  "registrado_en": "2026-11-12T22:47:00Z",   instante ISO 8601 en UTC
  "fecha_entrega": "2026-11-20"              fecha civil AAAA-MM-DD, sin hora; null si aún no tiene ruta
}

GET /api/v1/pedidos/{id}
200: { PedidoResumen, "documento_asesora": "XXXX4521",
       "lineas": [ { "producto": "10452", "descripcion": "Perfume Brisa 50 ml", "cantidad": 2,
                     "precio_catalogo": 89900, "devolvible": true } ] }
401 | 404

POST /api/v1/pedidos/{id}/devoluciones
Cabecera Idempotency-Key: UUID, obligatoria. La misma clave devuelve la respuesta original.
Cuerpo:
{
  "lineas": [ { "producto": "10452", "cantidad": 1, "motivo": "DEFECTUOSO" } ],
                       de 1 a 10; producto devolvible del pedido; cantidad de 1 a la pedida;
                       motivo DEFECTUOSO | FALTANTE | DIFERENTE_AL_PEDIDO
  "abono": {
    "tipo_documento": "CC",          CC (6 a 10 dígitos) | CE (6 a 12 dígitos)
    "numero_documento": "43874521",
    "banco": "BANCOLOMBIA",          BANCOLOMBIA | DAVIVIENDA | BOGOTA | BBVA | CAJA_SOCIAL
    "tipo_cuenta": "AHORROS",        AHORROS | CORRIENTE
    "numero_cuenta": "00412387650"   de 6 a 17 dígitos
  },
  "observacion": "..."               opcional, hasta 300 caracteres
}
201: { "id": "DV-88121", "estado": "RADICADA", "valor_estimado": 89900 }
400: { "errores": [ { "campo": "abono.numero_cuenta", "mensaje": "..." } ] }
401: { "codigo": "SESION_VENCIDA" }
409: { "codigo": "NO_DEVOLVIBLE" }          el pedido no está ENTREGADO o pasaron más de 8 días de la entrega
422: { "codigo": "TITULAR_NO_COINCIDE" }    el documento no es el de la asesora del pedido
```

### 4.3 Glosario del dominio

- Asesora: vendedora independiente que compra a la empresa y revende. Código AS-NNNNN.
- Agente: empleada del centro de atención que atiende las llamadas con la consola. Código AG-NNN.
- Turno: 6:00 a 14:00, 14:00 a 22:00 y 22:00 a 6:00. Al cambiar de turno, otra agente usa el mismo puesto y el mismo navegador.
- Campaña: periodo de tres semanas con su catálogo; va del lunes a las 00:00 al domingo de la tercera semana a las 23:59, hora de Colombia.
- Estado del pedido: REGISTRADO (sin ruta asignada), EN_RUTA (con fecha de entrega) y ENTREGADO.
- Fecha de entrega: día en que la transportadora entrega el pedido en el municipio de la asesora, según la programación de rutas de la campaña. Ese día la asesora espera en casa.
- Devolución: solicitud para devolver productos de un pedido ENTREGADO, hasta 8 días calendario después de la fecha de entrega. Las ayudas de venta (catálogos, bolsas) no se devuelven.
- Abono: pago del valor de los productos devueltos a una cuenta bancaria cuyo titular es la asesora del pedido.
- Documento enmascarado: últimos cuatro dígitos del documento de la asesora; la agente lo usa para confirmar con quién habla.


## 5. Lo que debes resolver

### 5.1 Parte 1: Aplicación y flujo de datos (30 min)

Construir desde cero la aplicación cliente, simular la API a partir del contrato de 3 endpoints y la pantalla de consulta con sus estados de carga, vacío y error, con pruebas de componentes.

La consulta lista los pedidos de C-17 (número, asesora, municipio, estado, valor a pagar, fecha de registro y de entrega) y busca por código o nombre de asesora. La API simulada sirve los datos de 4.1 y los errores del contrato. Las pruebas muestran los pedidos de 4.1 tal como los verá la agente.

Entregables de esta parte: código de la aplicación, API simulada, pruebas de componentes, README.md.

### 5.2 Parte 2: Formulario seguro y accesible (25 min)

Construir el formulario descrito, con datos sensibles, validación, manejo de la sesión, accesibilidad WCAG 2.2 AA y funcionamiento en Google Chrome, Microsoft Edge y Mozilla Firefox.

Desde un pedido ENTREGADO, la agente abre la solicitud de devolución: elige líneas, cantidad y motivo, y digita el documento y la cuenta que le dicta la asesora. Se ven el pedido, la asesora y su documento enmascarado. Si la sesión vence mientras la asesora busca sus documentos, la agente vuelve a ingresar sin digitar de nuevo. Los errores indican qué campo corregir y la solicitud no se registra dos veces.

Entregables de esta parte: código del formulario, pruebas del formulario.

### 5.3 Parte 3: Rendimiento, incidente y extensión (20 min)

Mostrar los 50000 registros descritos sin degradar la experiencia, controlar las búsquedas concurrentes, analizar el incidente descrito, registrar los riesgos técnicos y dejar una guía para que un desarrollador junior agregue una pantalla.

La consulta debe permitir recorrer los 50.000 pedidos de C-17 en una sola lista, ordenarla por fecha de registro o por valor a pagar y buscar mientras la agente escribe; la API simulada debe servir ese volumen.

El 17 de noviembre AS-50211 llamó por un perfume defectuoso; la devolución DV-88120 quedó en el pedido P-1709377 de AS-50237 y el abono fue retenido. La agente dice que la lista solo mostraba los de AS-50211; el supervisor, que eligió mal la fila; infraestructura sospecha de la caché del proxy y desarrollo, de la búsqueda de la API. Registros en 4.1.

INCIDENTE.md: hipótesis, evidencia que descarta cada una, causa raíz y cómo tu aplicación lo evita. RIESGOS.md: probabilidad, impacto y mitigación. La próxima campaña agrega una pantalla de consulta de devoluciones: GUIA-EXTENSION.md debe permitir que un desarrollador junior la agregue sin ayuda.

Entregables de esta parte: INCIDENTE.md, RIESGOS.md, GUIA-EXTENSION.md.


## 6. Requisitos no funcionales y restricciones

- Rendimiento: primeros pedidos en menos de 2 s; desplazarse, ordenar y buscar sin tareas de más de 200 ms en el hilo principal.
- Equipos y red: portátiles de 4 GB de RAM, pantalla de 1366 × 768; canal de 20 Mbps compartido por los 25 puestos y la telefonía IP.
- Chrome, Edge y Firefox. WCAG 2.2 AA.
- Ley 1581 de 2012: ningún dato personal de las asesoras queda en el almacenamiento, la caché ni el autocompletado del navegador.
- Sesión simulada; vence a los 10 minutos sin peticiones a la API (en DECISIONES.md, cómo entraría la identidad corporativa).
- El cliente nunca recibe el documento completo de la asesora.
- Fechas y horas: las de Colombia, en cualquier equipo.
- Tecnología: aprobada por IAS, ejecutable localmente.

## 7. Verificación y calidad

Tu entrega debe incluir pruebas automatizadas que se ejecuten con un solo comando documentado en el README, y al menos una verificación no funcional: una revisión automática de accesibilidad y una medición de rendimiento de la vista con más registros. Indica en DECISIONES.md qué probaste, qué no y por qué.

## 8. Registro de decisiones

DECISIONES.md es obligatorio y se evalúa tanto como la solución. Registra cada decisión que tomes, no solo las grandes: tecnología, arquitectura, patrones, diseño, datos, seguridad, rendimiento, pruebas y lo que decidiste no hacer. Para cada una explica qué alternativas consideraste y por qué elegiste la tuya en este contexto. En la sustentación tendrás que defender cada decisión registrada.

```markdown
# Registro de decisiones — DS-FE-20261119-fm9l
Inicio: <hora> · Fin de la Parte 1: <hora> · Fin: <hora>

## Supuestos
| # | Supuesto | Por qué lo asumí | Qué cambiaría si es falso |
|---|---|---|---|

## Decisiones
### D-01 <Título corto>
- **Tema:** stack | arquitectura | patrón | diseño | datos | seguridad | rendimiento | pruebas | operación | proceso | otro
- **Contexto:** qué problema o restricción obliga a decidir.
- **Alternativas consideradas:** al menos dos, con pros y contras en este contexto.
- **Decisión:** qué elegí.
- **Por qué:** la razón determinante, con datos del enunciado si aplica.
- **Consecuencias y trade-offs:** qué gano, qué sacrifico, qué deuda acepto.
- **Dónde se ve:** archivo, componente, commit o artefacto.

(Una entrada por cada decisión: no solo las grandes. Incluye lo que decidiste no hacer.)

## Lo que dejé fuera y por qué

## Si tuviera más tiempo
```

## 9. Uso de IA

Puedes usar asistentes de IA durante la prueba. No necesitas entregar tus conversaciones con la IA.
Ten presente que la evaluación no termina con la entrega. En una sustentación de 30 minutos, sin asistencia de IA, tendrás que:
- explicar tu solución de memoria y recorrerla sin ayuda;
- defender cada decisión de DECISIONES.md y las alternativas que descartaste;
- adaptar tu solución en vivo a un cambio que se te planteará;
- responder por cualquier parte de lo que entregaste.

Lo que no puedas explicar o defender en la sustentación no cuenta como evidencia, aunque esté en la entrega. Usa la IA como apoyo, pero toma tú cada decisión y asegúrate de entender todo lo que entregas.

## 10. Criterio de completitud

Tu prueba está completa cuando se cumple todo lo siguiente:
- Parte 1: La pantalla de consulta funciona contra la API simulada en sus tres estados y las pruebas de componentes pasan con un solo comando.
- Parte 2: El formulario valida, protege los datos sensibles y la sesión, y pasa la revisión automática de accesibilidad.
- Parte 3: La vista maneja el volumen sin bloquear la interfaz, INCIDENTE.md tiene causa raíz con evidencia y GUIA-EXTENSION.md permite agregar una pantalla sin ayuda.
- DECISIONES.md registra cada decisión con sus alternativas y las tres horas.

Una parte incompleta se evalúa por lo que muestra; lo que no alcanzaste a hacer se explorará en la sustentación.

## 11. Entrega

Entrega un repositorio Git con commits pequeños y descriptivos (la historia de commits se revisa) y un README con los comandos para instalar, ejecutar y probar.

Archivos obligatorios:
- `README.md`
- `DECISIONES.md`
- `INCIDENTE.md`
- `RIESGOS.md`
- `GUIA-EXTENSION.md`
