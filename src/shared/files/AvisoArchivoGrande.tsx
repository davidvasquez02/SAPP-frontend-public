import { useEffect, useState } from 'react'
import { EVENTO_ARCHIVO_GRANDE, type ArchivoRechazado } from './limiteArchivos'
import './AvisoArchivoGrande.css'

/** Aviso que aparece cuando se intenta cargar un archivo más grande de lo permitido. */
export const AvisoArchivoGrande = () => {
  const [rechazo, setRechazo] = useState<ArchivoRechazado | null>(null)

  useEffect(() => {
    const mostrar = (event: Event) => setRechazo((event as CustomEvent<ArchivoRechazado>).detail)
    window.addEventListener(EVENTO_ARCHIVO_GRANDE, mostrar)
    return () => window.removeEventListener(EVENTO_ARCHIVO_GRANDE, mostrar)
  }, [])

  useEffect(() => {
    if (!rechazo) return
    const temporizador = window.setTimeout(() => setRechazo(null), 10000)
    return () => window.clearTimeout(temporizador)
  }, [rechazo])

  if (!rechazo) return null
  const ingles = rechazo.idioma === 'en'

  return (
    <div className="aviso-archivo-grande" role="alert">
      <span className="aviso-archivo-grande__icono" aria-hidden="true">!</span>
      <div>
        <strong>
          {ingles ? `The maximum file size is ${rechazo.maximoMb} MB` : `El tamaño máximo por archivo es de ${rechazo.maximoMb} MB`}
        </strong>
        <p>{ingles ? 'Not uploaded: ' : 'No se cargó: '}{rechazo.nombres.join(', ')}</p>
      </div>
      <button type="button" aria-label={ingles ? 'Close' : 'Cerrar'} onClick={() => setRechazo(null)}>×</button>
    </div>
  )
}
