import type { Banco, EstadoPedido, Motivo, Orden, TipoCuenta } from './api/contrato'

const formatoConteo = new Intl.NumberFormat('es-CO')

export const TEXTOS = {
  menu: {
    consultaPedidos: 'Consulta de pedidos',
  },
  app: {
    titulo: 'Consola de atención a asesoras',
    navegacion: 'Pantallas',
    cerrarSesion: 'Cerrar sesión',
    agente: (codigo: string) => `Agente ${codigo}`,
  },
  sesion: {
    tituloIngreso: 'Ingresar a la consola',
    tituloVencida: 'Su sesión venció',
    explicacionVencida:
      'Vuelva a ingresar para continuar. Lo que digitó se conserva si ingresa con el mismo código de agente.',
    codigoAgente: 'Código de agente',
    ayudaCodigo: 'Formato AG-NNN, por ejemplo AG-112.',
    errorCodigo: 'Escriba el código con el formato AG-NNN.',
    ingresar: 'Ingresar',
  },
  consulta: {
    titulo: (campana: string) => `Pedidos de la campaña ${campana}`,
    buscar: 'Buscar por código o nombre de asesora',
    ayudaBuscar: 'Por ejemplo AS-50211 o Ospina. La lista se actualiza al dejar de escribir.',
    ordenar: 'Ordenar por',
    resultados: (total: number, q: string) => {
      const cantidad = `${formatoConteo.format(total)} ${total === 1 ? 'pedido' : 'pedidos'}`
      return q === '' ? cantidad : `${cantidad} para «${q}»`
    },
    cargando: 'Cargando pedidos…',
    cargandoMas: 'Cargando más pedidos…',
    vacio: (campana: string, q: string) => `No hay pedidos de ${campana} para «${q}». Revise el código o el nombre.`,
    error: 'No se pudieron cargar los pedidos.',
    noDisponible: (segundos: number | null) =>
      segundos === null
        ? 'El servicio no está disponible. Intente de nuevo en unos segundos.'
        : `El servicio no está disponible. Intente de nuevo en ${segundos} segundos.`,
    reintentar: 'Reintentar',
    solicitarDevolucion: 'Devolución',
    etiquetaDevolucion: (pedido: string, nombre: string) => `Solicitar devolución del pedido ${pedido} de ${nombre}`,
    columnas: {
      pedido: 'Pedido',
      asesora: 'Asesora',
      municipio: 'Municipio',
      estado: 'Estado',
      valor: 'Valor a pagar',
      registro: 'Registrado',
      entrega: 'Entrega',
      acciones: 'Acciones',
    },
    sinRuta: 'Sin ruta',
  },
  devolucion: {
    titulo: (pedido: string) => `Devolución del pedido ${pedido}`,
    volver: 'Volver a la consulta',
    asesora: 'Asesora',
    documentoEnmascarado: 'Documento termina en',
    entrega: 'Entregado el',
    cargando: 'Cargando el pedido…',
    noEncontrado: 'El pedido no existe.',
    errorCarga: 'No se pudo cargar el pedido.',
    noEntregado: 'Solo se pueden devolver productos de pedidos entregados.',
    productos: 'Productos a devolver',
    devolver: (descripcion: string) => `Devolver ${descripcion}`,
    cantidad: 'Cantidad',
    de: (maximo: number) => `de ${maximo}`,
    motivo: 'Motivo',
    elegir: 'Elija…',
    ayudaVenta: 'Ayuda de venta: no se devuelve',
    abono: 'Cuenta para el abono (titular: la asesora del pedido)',
    tipoDocumento: 'Tipo de documento',
    numeroDocumento: 'Número de documento',
    banco: 'Banco',
    tipoCuenta: 'Tipo de cuenta',
    numeroCuenta: 'Número de cuenta',
    observacion: 'Observación (opcional)',
    registrar: 'Registrar devolución',
    registrando: 'Registrando…',
    resumenErrores: 'Corrija estos campos:',
    titularNoCoincide: 'El documento no es el de la asesora del pedido. Confírmelo con ella.',
    noDevolvible: 'Este pedido ya no admite devoluciones: no está entregado o pasaron más de 8 días desde la entrega.',
    noDisponible: 'El servicio no está disponible. Intente registrar de nuevo en unos segundos; no se duplicará.',
    errorInesperado: 'No se pudo registrar la devolución. Intente de nuevo; no se duplicará.',
    radicada: (id: string, valor: string) => `Devolución ${id} radicada. Valor estimado del abono: ${valor}.`,
    nuevaConsulta: 'Volver a la consulta',
  },
  estados: { REGISTRADO: 'Registrado', EN_RUTA: 'En ruta', ENTREGADO: 'Entregado' } satisfies Record<EstadoPedido, string>,
  ordenes: {
    registrado_en_desc: 'Registro: más reciente primero',
    registrado_en_asc: 'Registro: más antiguo primero',
    valor_a_pagar_desc: 'Valor a pagar: mayor primero',
    valor_a_pagar_asc: 'Valor a pagar: menor primero',
  } satisfies Record<Orden, string>,
  motivos: {
    DEFECTUOSO: 'Defectuoso',
    FALTANTE: 'Faltante',
    DIFERENTE_AL_PEDIDO: 'Diferente al pedido',
  } satisfies Record<Motivo, string>,
  bancos: {
    BANCOLOMBIA: 'Bancolombia',
    DAVIVIENDA: 'Davivienda',
    BOGOTA: 'Banco de Bogotá',
    BBVA: 'BBVA',
    CAJA_SOCIAL: 'Banco Caja Social',
  } satisfies Record<Banco, string>,
  tiposCuenta: { AHORROS: 'Ahorros', CORRIENTE: 'Corriente' } satisfies Record<TipoCuenta, string>,
} as const
