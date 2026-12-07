/** Tamaño máximo de cualquier documento que se carga al sistema. */
export const MAXIMO_MB = 5
export const MAXIMO_BYTES_ARCHIVO = MAXIMO_MB * 1024 * 1024
export const EVENTO_ARCHIVO_GRANDE = 'sapp:archivo-demasiado-grande'

export interface ArchivoRechazado {
  nombres: string[]
  maximoMb: number
  idioma: string
}

export const archivosQueExceden = <T extends { size: number }>(archivos: T[], maximoBytes = MAXIMO_BYTES_ARCHIVO): T[] =>
  archivos.filter((archivo) => archivo.size > maximoBytes)

/**
 * Aplica el límite a todos los <input type="file"> (también a los archivos arrastrados, que pasan por el mismo evento).
 * Si algún archivo lo supera, la selección se descarta antes de que la pantalla la reciba y se muestra el aviso. Un
 * input puede pedir un límite menor con data-max-mb y el aviso en inglés con data-lang="en".
 */
export const installLimiteArchivos = (doc: Document = document): (() => void) => {
  const alCambiar = (event: Event) => {
    const input = event.target
    if (!(input instanceof HTMLInputElement) || input.type !== 'file') return
    const maximoMb = Number(input.dataset.maxMb) || MAXIMO_MB
    const grandes = archivosQueExceden(Array.from(input.files ?? []), maximoMb * 1024 * 1024)
    if (grandes.length === 0) return

    event.stopImmediatePropagation()
    input.value = ''
    window.dispatchEvent(new CustomEvent<ArchivoRechazado>(EVENTO_ARCHIVO_GRANDE, {
      detail: { nombres: grandes.map((archivo) => archivo.name), maximoMb, idioma: input.dataset.lang ?? 'es' },
    }))
  }

  // en captura y sobre el documento: se ejecuta antes que los onChange de React
  doc.addEventListener('change', alCambiar, true)
  return () => doc.removeEventListener('change', alCambiar, true)
}
