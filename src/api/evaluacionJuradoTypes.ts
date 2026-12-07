export interface CatalogoEvaluacionDto {
  codigo: string
  nombre: string
  descripcion?: string | null
}

export interface EvaluacionRegistradaDto {
  id?: number
  momento?: string
  concepto?: string | null
  resultado?: string | null
  momentoCodigo?: string
  momentoNombre?: string
  conceptoCodigo?: string | null
  conceptoNombre?: string | null
  resultadoCodigo?: string | null
  resultadoNombre?: string | null
  nota?: number | null
  observaciones?: string | null
  rubricaDisponible?: boolean
  rubricaNombreArchivo?: string | null
  correccionesNombreArchivo?: string | null
  fechaRegistro?: string | null
  /** 1 = concepto original; 2 en adelante = emitidos tras las correcciones del estudiante. */
  ronda?: number | null
}

export interface MomentoPendienteDto {
  codigo: string
  nombre?: string | null
  requiereConcepto?: boolean
  requiereResultado?: boolean
  requiereNota?: boolean
}

export interface SesionEvaluadorDto {
  juradoId?: number
  nombreJurado: string
  tratamientoJurado?: string | null
  idioma?: string | null
  estadoInvitacion: string
  motivoDeclinacion?: string | null
  fechaLimiteEvaluacion?: string | null
  fechaExpiracionEnlace?: string | null
  titulo: string | null
  resumen?: string | null
  nombreEstudiante?: string | null
  programa?: string | null
  tipoTramiteCodigo?: string | null
  tipoTramite?: string | null
  tipoSolicitudCodigo?: string | null
  documentoId?: number | null
  documentoNombre?: string | null
  documentoDisponible: boolean
  cartaRespuestasNombre?: string | null
  rubricaDisponible?: boolean
  fechaSustentacion?: string | null
  modalidadSustentacion?: string | null
  lugarSustentacion?: string | null
  enlaceSustentacion?: string | null
  puedeResponderInvitacion: boolean
  puedeEvaluar: boolean
  momentosPendientes: Array<string | MomentoPendienteDto>
  evaluaciones: EvaluacionRegistradaDto[]
  /** Mayor que 1 cuando el concepto pendiente es sobre las correcciones del estudiante. */
  rondaConceptos?: number | null
  conceptos?: CatalogoEvaluacionDto[]
  resultados?: CatalogoEvaluacionDto[]
  catalogos?: {
    conceptos?: CatalogoEvaluacionDto[]
    resultados?: CatalogoEvaluacionDto[]
  }
}

export interface DocumentoEvaluacionDto {
  nombreArchivo: string
  mimeType: string
  tamanoBytes: number
  contenidoBase64: string
}

export interface RegistrarEvaluacionPayload {
  momentoCodigo: string
  conceptoCodigo: string | null
  resultadoCodigo: string | null
  nota: number | null
  observaciones: string | null
  rubricaContenidoBase64?: string
  rubricaMimeType?: string
  rubricaTamanoBytes?: number
  rubricaChecksum?: string
  rubricaNombreArchivo?: string
  archivoCorrecciones?: Pick<DocumentoEvaluacionDto, 'nombreArchivo' | 'mimeType' | 'contenidoBase64'>
}
