import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { renderizar, ingresarComo } from '../pruebas/renderizar'
import { servidorApi } from '../pruebas/servidorApi'
import { usarEscenario, vencerSesiones } from '../mocks/apiSimulada'
import { violacionesDeAccesibilidad } from '../pruebas/accesibilidad'

type Usuario = ReturnType<typeof renderizar>['usuario']

async function abrirDevolucion(usuario: Usuario, pedido: string, nombre: string) {
  await ingresarComo(usuario)
  await screen.findByText('6 pedidos')
  await usuario.click(screen.getByRole('button', { name: `Solicitar devolución del pedido ${pedido} de ${nombre}` }))
  await screen.findByRole('heading', { name: `Devolución del pedido ${pedido}` })
  await screen.findByText('Devolver Perfume Brisa 50 ml')
}

async function llenarPerfumeDefectuoso(usuario: Usuario, documento: string, cuenta: string) {
  await usuario.click(screen.getByLabelText('Devolver Perfume Brisa 50 ml'))
  await usuario.selectOptions(screen.getByLabelText('Motivo'), 'DEFECTUOSO')
  await usuario.type(screen.getByLabelText('Número de documento'), documento)
  await usuario.selectOptions(screen.getByLabelText('Banco'), 'BANCOLOMBIA')
  await usuario.selectOptions(screen.getByLabelText('Tipo de cuenta'), 'AHORROS')
  await usuario.type(screen.getByLabelText('Número de cuenta'), cuenta)
}

function clavesDeIdempotencia(espia: { mock: { calls: unknown[][] } }): string[] {
  return espia.mock.calls
    .map((llamada) => llamada[1] as RequestInit | undefined)
    .filter((init) => init?.method === 'POST')
    .map((init) => (init?.headers as Record<string, string>)['Idempotency-Key'])
}

describe('Solicitud de devolución', () => {
  it('muestra el pedido, la asesora y su documento enmascarado, y no deja elegir ayudas de venta', async () => {
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')

    expect(screen.getByText('AS-50211 · Luz Dary Ospina Gómez')).toBeInTheDocument()
    expect(screen.getByText('XXXX4521')).toBeInTheDocument()
    expect(screen.getByText('Ayuda de venta: no se devuelve')).toBeInTheDocument()
    expect(screen.queryByLabelText(/Devolver Catálogo C-18/)).not.toBeInTheDocument()
  })

  it('registra la devolución del perfume con la cuenta de la asesora del pedido', async () => {
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await llenarPerfumeDefectuoso(usuario, '43874521', '00412387650')
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))

    expect(await screen.findByText(/Devolución DV-\d+ radicada\. Valor estimado del abono: \$\s89\.900\./)).toBeInTheDocument()
    expect(screen.queryByDisplayValue('00412387650')).not.toBeInTheDocument()
  })

  it('indica qué campos corregir y lleva el foco al resumen de errores', async () => {
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await usuario.type(screen.getByLabelText('Número de documento'), '123')
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))

    const resumen = await screen.findByRole('heading', { name: 'Corrija estos campos:' })
    await waitFor(() => expect(resumen.parentElement).toHaveFocus())
    expect(screen.getByRole('link', { name: 'Elija al menos un producto para devolver.' })).toHaveAttribute('href', '#dev-lineas')
    const documento = screen.getByLabelText('Número de documento')
    expect(documento).toHaveAttribute('aria-invalid', 'true')
    expect(documento).toHaveAccessibleDescription('Escriba el documento con 6 a 10 dígitos, sin puntos ni espacios.')
    expect(screen.getByLabelText('Número de cuenta')).toHaveAccessibleDescription(/6 a 17 dígitos/)
  })

  it('rechaza un documento que no es de la asesora del pedido (caso del 17 de noviembre)', async () => {
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1709377', 'Gloria Patricia Arango Mejía')
    expect(screen.getByText('XXXX0938')).toBeInTheDocument()
    await llenarPerfumeDefectuoso(usuario, '43874521', '00412387650')
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))

    await waitFor(() =>
      expect(screen.getByLabelText('Número de documento')).toHaveAccessibleDescription(
        'El documento no es el de la asesora del pedido. Confírmelo con ella.',
      ),
    )
  })

  it('avisa cuando el pedido ya no admite devoluciones (409)', async () => {
    servidorApi.use(http.post('/api/v1/pedidos/:id/devoluciones', () => HttpResponse.json({ codigo: 'NO_DEVOLVIBLE' }, { status: 409 })))
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await llenarPerfumeDefectuoso(usuario, '43874521', '00412387650')
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('pasaron más de 8 días desde la entrega')
  })

  it('muestra en su campo los errores 400 que devuelve la API', async () => {
    servidorApi.use(
      http.post('/api/v1/pedidos/:id/devoluciones', () =>
        HttpResponse.json({ errores: [{ campo: 'abono.numero_cuenta', mensaje: 'La cuenta no existe en el banco.' }] }, { status: 400 }),
      ),
    )
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await llenarPerfumeDefectuoso(usuario, '43874521', '00412387650')
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))

    await waitFor(() => expect(screen.getByLabelText('Número de cuenta')).toHaveAccessibleDescription('La cuenta no existe en el banco.'))
  })

  it('muestra un mensaje general si la API señala un campo que no está en el formulario', async () => {
    servidorApi.use(
      http.post('/api/v1/pedidos/:id/devoluciones', () =>
        HttpResponse.json({ errores: [{ campo: 'Idempotency-Key', mensaje: 'Obligatoria' }] }, { status: 400 }),
      ),
    )
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await llenarPerfumeDefectuoso(usuario, '43874521', '00412387650')
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo registrar la devolución')
    expect(screen.queryByText('Obligatoria')).not.toBeInTheDocument()
  })

  it('conserva lo digitado si la sesión vence y la misma agente vuelve a ingresar, sin guardarlo en el navegador', async () => {
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await llenarPerfumeDefectuoso(usuario, '43874521', '00412387650')
    vencerSesiones()
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))

    const dialogo = await screen.findByRole('alertdialog', { name: 'Su sesión venció' })
    expect(localStorage.length + sessionStorage.length).toBe(0)
    expect(document.cookie).toBe('')
    await usuario.type(within(dialogo).getByLabelText('Código de agente'), 'AG-112')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Ingresar' }))

    expect(screen.getByLabelText('Número de cuenta')).toHaveValue('00412387650')
    expect(screen.getByRole('button', { name: 'Registrar devolución' })).toHaveFocus()
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))
    expect(await screen.findByText(/radicada/)).toBeInTheDocument()
  })

  it('pide volver a ingresar y oculta el formulario si pasa el tiempo de inactividad sin peticiones', async () => {
    const { usuario } = renderizar(undefined, { inactividadMs: 1500 })
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await usuario.type(screen.getByLabelText('Número de cuenta'), '00412387650')

    expect(await screen.findByRole('alertdialog', {}, { timeout: 3000 })).toBeInTheDocument()
    await usuario.type(screen.getByRole('textbox', { name: 'Código de agente' }), 'AG-112')
    await usuario.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(screen.getByLabelText('Número de cuenta')).toHaveValue('00412387650')
  })

  it('descarta el borrador si ingresa otra agente (cambio de turno en el mismo puesto)', async () => {
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await llenarPerfumeDefectuoso(usuario, '43874521', '00412387650')
    vencerSesiones()
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))

    const dialogo = await screen.findByRole('alertdialog', { name: 'Su sesión venció' })
    await usuario.type(within(dialogo).getByLabelText('Código de agente'), 'AG-205')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Ingresar' }))

    expect(screen.getByText('Agente AG-205')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Pedidos de la campaña C-17' })).toBeInTheDocument()
    expect(screen.queryByText('XXXX4521')).not.toBeInTheDocument()
    expect(screen.queryByDisplayValue('00412387650')).not.toBeInTheDocument()
  })

  it('no registra dos veces: reintenta con la misma Idempotency-Key tras un 503', async () => {
    const espia = vi.spyOn(globalThis, 'fetch')
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await llenarPerfumeDefectuoso(usuario, '43874521', '00412387650')

    usarEscenario('no-disponible')
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no se duplicará')

    usarEscenario('normal')
    await usuario.dblClick(screen.getByRole('button', { name: 'Registrar devolución' }))
    expect(await screen.findByText(/radicada/)).toBeInTheDocument()

    const claves = clavesDeIdempotencia(espia)
    expect(claves.length).toBe(2)
    expect(new Set(claves).size).toBe(1)
    espia.mockRestore()
  })

  it('usa otra Idempotency-Key si la agente cambia la solicitud después de un 503', async () => {
    const espia = vi.spyOn(globalThis, 'fetch')
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await llenarPerfumeDefectuoso(usuario, '43874521', '00412387650')

    usarEscenario('no-disponible')
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))
    await screen.findByRole('alert')
    usarEscenario('normal')
    await usuario.type(screen.getByLabelText('Número de cuenta'), '9')
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))
    await screen.findByText(/radicada/)

    const claves = clavesDeIdempotencia(espia)
    expect(claves.length).toBe(2)
    expect(new Set(claves).size).toBe(2)
    espia.mockRestore()
  })

  it('no deja datos personales al autocompletado del navegador', async () => {
    const { usuario } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    for (const etiqueta of ['Número de documento', 'Número de cuenta']) {
      expect(screen.getByLabelText(etiqueta)).toHaveAttribute('autocomplete', 'off')
    }
  })

  it('no tiene violaciones automáticas de accesibilidad, ni con errores visibles', async () => {
    const { usuario, container } = renderizar()
    await abrirDevolucion(usuario, 'P-1708812', 'Luz Dary Ospina Gómez')
    await usuario.click(screen.getByLabelText('Devolver Perfume Brisa 50 ml'))
    expect(await violacionesDeAccesibilidad(container)).toEqual([])
    await usuario.click(screen.getByRole('button', { name: 'Registrar devolución' }))
    await screen.findByRole('heading', { name: 'Corrija estos campos:' })
    expect(await violacionesDeAccesibilidad(container)).toEqual([])
  })
})
