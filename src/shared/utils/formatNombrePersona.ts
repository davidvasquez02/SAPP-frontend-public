/** Formato de presentación; no modifica el nombre almacenado ni los payloads. */
export const formatNombrePersona = (nombre: string | null | undefined): string =>
  (nombre ?? '').trim().toLocaleLowerCase('es-CO')
    .replace(/(^|[\s\p{Pd}]+)(\p{L})/gu, (_, separador: string, letra: string) =>
      separador + letra.toLocaleUpperCase('es-CO'))
