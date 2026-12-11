import { TEXTOS } from '../textos'
import { FormularioIngreso } from './FormularioIngreso'

interface Props {
  onIngresar: (agente: string) => void
}

export function DialogoReingreso({ onIngresar }: Readonly<Props>) {
  return (
    <div className="fondo-dialogo">
      <div role="alertdialog" aria-modal="true" aria-label={TEXTOS.sesion.tituloVencida} className="dialogo">
        <FormularioIngreso
          titulo={TEXTOS.sesion.tituloVencida}
          explicacion={TEXTOS.sesion.explicacionVencida}
          onIngresar={onIngresar}
        />
      </div>
    </div>
  )
}
