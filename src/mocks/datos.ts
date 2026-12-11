import type { EstadoPedido, LineaPedido, PedidoResumen } from '../api/contrato'

export const CAMPANA_SIMULADA = 'C-17'
export const TOTAL_PEDIDOS_C17 = 50000
export const HOY_SIMULADO = '2026-11-19'

export const RUTAS_C17: Record<string, string> = {
  Rionegro: '2026-11-13',
  Marinilla: '2026-11-13',
  Manizales: '2026-11-18',
  Pereira: '2026-11-20',
  Armenia: '2026-11-24',
}

export const PEDIDOS_EJEMPLO: PedidoResumen[] = [
  { id: 'P-1708812', asesora: 'AS-50211', nombre_asesora: 'Luz Dary Ospina Gómez', municipio: 'Rionegro', estado: 'ENTREGADO', valor_a_pagar: 306160, registrado_en: '2026-11-09T14:05:00Z', fecha_entrega: '2026-11-13' },
  { id: 'P-1709377', asesora: 'AS-50237', nombre_asesora: 'Gloria Patricia Arango Mejía', municipio: 'Marinilla', estado: 'ENTREGADO', valor_a_pagar: 114275, registrado_en: '2026-11-10T16:32:00Z', fecha_entrega: '2026-11-13' },
  { id: 'P-1711530', asesora: 'AS-48790', nombre_asesora: 'María Camila Peña Ríos', municipio: 'Pereira', estado: 'EN_RUTA', valor_a_pagar: 138540, registrado_en: '2026-11-12T22:47:00Z', fecha_entrega: '2026-11-20' },
  { id: 'P-1712088', asesora: 'AS-51902', nombre_asesora: 'Yurany Cardona Henao', municipio: 'Manizales', estado: 'ENTREGADO', valor_a_pagar: 73350, registrado_en: '2026-11-13T03:20:00Z', fecha_entrega: '2026-11-18' },
  { id: 'P-1713350', asesora: 'AS-49015', nombre_asesora: 'Ana Lucía Pena Villa', municipio: 'Armenia', estado: 'EN_RUTA', valor_a_pagar: 212000, registrado_en: '2026-11-15T19:02:00Z', fecha_entrega: '2026-11-24' },
  { id: 'P-1714456', asesora: 'AS-50211', nombre_asesora: 'Luz Dary Ospina Gómez', municipio: 'Rionegro', estado: 'REGISTRADO', valor_a_pagar: 161850, registrado_en: '2026-11-18T01:15:00Z', fecha_entrega: null },
]

export const LINEAS_EJEMPLO: Record<string, LineaPedido[]> = {
  'P-1708812': [
    { producto: '10452', descripcion: 'Perfume Brisa 50 ml', cantidad: 2, precio_catalogo: 89900, devolvible: true },
    { producto: '30777', descripcion: 'Set de ollas antiadherentes 5 piezas', cantidad: 1, precio_catalogo: 249000, devolvible: true },
    { producto: '90001', descripcion: 'Catálogo C-18 (ayuda de venta)', cantidad: 1, precio_catalogo: 6000, devolvible: false },
  ],
  'P-1709377': [
    { producto: '10452', descripcion: 'Perfume Brisa 50 ml', cantidad: 1, precio_catalogo: 89900, devolvible: true },
    { producto: '41120', descripcion: 'Labial mate Coral', cantidad: 2, precio_catalogo: 24900, devolvible: true },
    { producto: '90015', descripcion: 'Bolsas de entrega x 20 (ayuda de venta)', cantidad: 1, precio_catalogo: 9500, devolvible: false },
  ],
  'P-1712088': [
    { producto: '20318', descripcion: 'Crema corporal Avena 400 ml', cantidad: 2, precio_catalogo: 32450, devolvible: true },
    { producto: '41120', descripcion: 'Labial mate Coral', cantidad: 1, precio_catalogo: 24900, devolvible: true },
  ],
}

export interface DocumentoAsesora {
  tipo: 'CC' | 'CE'
  numero: string
}

export const DOCUMENTOS_EJEMPLO: Record<string, DocumentoAsesora> = {
  'AS-50211': { tipo: 'CC', numero: '43874521' },
  'AS-50237': { tipo: 'CC', numero: '32110938' },
  'AS-51902': { tipo: 'CC', numero: '1053806617' },
}

const NOMBRES = ['Luz', 'Gloria', 'María', 'Ana', 'Yurany', 'Diana', 'Paola', 'Sandra', 'Claudia', 'Marta', 'Natalia', 'Adriana']
const APELLIDOS = ['Ospina', 'Arango', 'Peña', 'Cardona', 'Villa', 'Gómez', 'Henao', 'Ríos', 'Mejía', 'Zapata', 'Restrepo', 'Muñoz']
const MUNICIPIOS = Object.keys(RUTAS_C17)
const INICIO_C17_MS = Date.parse('2026-11-09T05:00:00Z')
const MINUTOS_REGISTRO = 9 * 24 * 60
const ESTADOS: EstadoPedido[] = ['ENTREGADO', 'EN_RUTA', 'REGISTRADO']

function generadorDeterminista(semilla: number): () => number {
  let estado = semilla
  return () => {
    estado = (estado * 1103515245 + 12345) % 2147483648
    return estado / 2147483648
  }
}

function elegir<T>(azar: () => number, opciones: readonly T[]): T {
  return opciones[Math.floor(azar() * opciones.length)]
}

function generarPedido(indice: number, azar: () => number): PedidoResumen {
  const municipio = elegir(azar, MUNICIPIOS)
  const estado = elegir(azar, ESTADOS)
  const minutos = Math.floor(azar() * MINUTOS_REGISTRO)
  return {
    id: `P-${1800000 + indice}`,
    asesora: `AS-${60000 + Math.floor(azar() * 20000)}`,
    nombre_asesora: `${elegir(azar, NOMBRES)} ${elegir(azar, APELLIDOS)} ${elegir(azar, APELLIDOS)}`,
    municipio,
    estado,
    valor_a_pagar: 20000 + Math.floor(azar() * 400) * 1000,
    registrado_en: new Date(INICIO_C17_MS + minutos * 60000).toISOString().replace('.000Z', 'Z'),
    fecha_entrega: estado === 'REGISTRADO' ? null : RUTAS_C17[municipio],
  }
}

export function generarPedidosC17(total = TOTAL_PEDIDOS_C17): PedidoResumen[] {
  const azar = generadorDeterminista(17)
  const generados = Array.from({ length: total - PEDIDOS_EJEMPLO.length }, (_, i) => generarPedido(i, azar))
  return [...PEDIDOS_EJEMPLO, ...generados]
}

export function lineasGeneradas(): LineaPedido[] {
  return [
    { producto: '10452', descripcion: 'Perfume Brisa 50 ml', cantidad: 1, precio_catalogo: 89900, devolvible: true },
    { producto: '90001', descripcion: 'Catálogo C-18 (ayuda de venta)', cantidad: 1, precio_catalogo: 6000, devolvible: false },
  ]
}

export function documentoGenerado(asesora: string): DocumentoAsesora {
  return { tipo: 'CC', numero: `10${asesora.slice(3)}00` }
}
