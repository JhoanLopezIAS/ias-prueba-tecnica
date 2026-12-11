export const ESTADOS_PEDIDO = ['REGISTRADO', 'EN_RUTA', 'ENTREGADO'] as const
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number]

export const ORDENES = ['registrado_en_desc', 'registrado_en_asc', 'valor_a_pagar_desc', 'valor_a_pagar_asc'] as const
export type Orden = (typeof ORDENES)[number]

export const MOTIVOS = ['DEFECTUOSO', 'FALTANTE', 'DIFERENTE_AL_PEDIDO'] as const
export type Motivo = (typeof MOTIVOS)[number]

export const TIPOS_DOCUMENTO = ['CC', 'CE'] as const
export type TipoDocumento = (typeof TIPOS_DOCUMENTO)[number]

export const BANCOS = ['BANCOLOMBIA', 'DAVIVIENDA', 'BOGOTA', 'BBVA', 'CAJA_SOCIAL'] as const
export type Banco = (typeof BANCOS)[number]

export const TIPOS_CUENTA = ['AHORROS', 'CORRIENTE'] as const
export type TipoCuenta = (typeof TIPOS_CUENTA)[number]

export const TAMANO_MAXIMO_PAGINA = 200

export interface PedidoResumen {
  id: string
  asesora: string
  nombre_asesora: string
  municipio: string
  estado: EstadoPedido
  valor_a_pagar: number
  registrado_en: string
  fecha_entrega: string | null
}

export interface PaginaPedidos {
  items: PedidoResumen[]
  total: number
  siguiente_cursor: string | null
}

export interface LineaPedido {
  producto: string
  descripcion: string
  cantidad: number
  precio_catalogo: number
  devolvible: boolean
}

export interface PedidoDetalle extends PedidoResumen {
  documento_asesora: string
  lineas: LineaPedido[]
}

export interface LineaDevolucion {
  producto: string
  cantidad: number
  motivo: Motivo
}

export interface Abono {
  tipo_documento: TipoDocumento
  numero_documento: string
  banco: Banco
  tipo_cuenta: TipoCuenta
  numero_cuenta: string
}

export interface SolicitudDevolucion {
  lineas: LineaDevolucion[]
  abono: Abono
  observacion?: string
}

export interface DevolucionRadicada {
  id: string
  estado: 'RADICADA'
  valor_estimado: number
}

export interface ErrorDeCampo {
  campo: string
  mensaje: string
}

export const CODIGOS_ERROR = ['SESION_VENCIDA', 'NO_DISPONIBLE', 'NO_DEVOLVIBLE', 'TITULAR_NO_COINCIDE'] as const
export type CodigoError = (typeof CODIGOS_ERROR)[number]
