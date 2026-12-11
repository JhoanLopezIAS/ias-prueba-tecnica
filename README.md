# Consola de atención a asesoras — Nativa Hogar

Aplicación cliente para que las agentes del centro de atención de Itagüí consulten los pedidos de la campaña C-17 y registren solicitudes de devolución. Funciona contra una API simulada que sigue el contrato de 3 endpoints.

## Requisitos

- Node.js 22 o superior y npm 10 o superior.
- Google Chrome, Microsoft Edge o Mozilla Firefox en versiones actuales.

## Comandos

| Qué | Comando |
|---|---|
| Instalar dependencias | `npm install` |
| Ejecutar en local | `npm run dev` y abrir la URL que muestra la consola (por defecto http://localhost:5173) |
| Correr todas las pruebas (componentes, formulario, accesibilidad y rendimiento) | `npm test` |
| Revisar tipos | `npm run typecheck` |
| Generar el build | `npm run build` |

Para ingresar, escriba un código de agente con el formato `AG-NNN`, por ejemplo `AG-112`.

### Escenarios de la API simulada

- Normal: 50.000 pedidos de C-17. Incluye los 6 pedidos de ejemplo del enunciado; el resto son sintéticos.
- Servicio no disponible: abra la app con `?escenario=no-disponible` para ver el error 503 con `Retry-After`.
- La API simulada toma como fecha de hoy el 19 de noviembre de 2026. Así, P-1708812 y P-1709377 todavía admiten devolución y la regla de 8 días se puede probar.
- Documentos que dictan las asesoras: AS-50211 → CC 43874521, AS-50237 → CC 32110938, AS-51902 → CC 1053806617.

## Configuración

La campaña que consulta la app sale de la variable `VITE_CAMPANA`, en `.env.development`, `.env.production` y `.env.test`. Para cambiar de campaña se cambia ese valor; no se toca el código. Si falta o no tiene el formato `C-NN`, la app no arranca y dice el motivo. `VITE_API_SIMULADA` enciende la API simulada: `true` en desarrollo y pruebas, `false` en producción, para que sus datos no lleguen al build. Estos archivos no tienen secretos; los valores locales van en `.env.local`, que no se sube al repo.

## Estructura

```
src/
  api/          contrato (tipos), cliente HTTP y funciones de los 3 endpoints
  dominio/      reglas puras: validación de la devolución y formatos de fecha y pesos
  sesion/       sesión en memoria, ingreso y reingreso
  pedidos/      pantalla de consulta, tabla virtual y consultas
  devolucion/   formulario de solicitud de devolución
  mocks/        API simulada (MSW) y datos de C-17
  pruebas/      configuración y utilidades de pruebas
  configuracion.ts  configuración del ambiente (campaña)
  pantallas.tsx catálogo de pantallas y navegación
  textos.ts     todos los textos visibles
```

## Documentos

- [DECISIONES.md](DECISIONES.md): decisiones, alternativas y supuestos.
- [INCIDENTE.md](INCIDENTE.md): análisis del incidente del 17 de noviembre.
- [RIESGOS.md](RIESGOS.md): riesgos técnicos.
- [GUIA-EXTENSION.md](GUIA-EXTENSION.md): cómo agregar una pantalla.
