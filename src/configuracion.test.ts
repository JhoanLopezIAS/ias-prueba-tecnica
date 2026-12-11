import { leerConfiguracion } from './configuracion'

describe('Configuración', () => {
  it('lee la campaña del ambiente', () => {
    expect(leerConfiguracion({ VITE_CAMPANA: 'C-18' })).toEqual({ campana: 'C-18' })
  })

  it.each([undefined, '', 'C17', '17'])('falla y dice el motivo si la campaña es «%s»', (valor) => {
    expect(() => leerConfiguracion({ VITE_CAMPANA: valor })).toThrow(/VITE_CAMPANA debe tener el formato C-NN/)
  })
})
