import { httpGet, httpPost } from '../shared/http/httpClient'
import type {
  DocumentoEvaluacionDto,
  RegistrarEvaluacionPayload,
  SesionEvaluadorDto,
} from './evaluacionJuradoTypes'

interface ApiResponse<T> {
  ok: boolean
  message: string
  data: T
}

const route = (token: string, suffix = '') =>
  `/evaluacion/${encodeURIComponent(token)}${suffix}`

export const getSesionEvaluador = async (token: string) =>
  (await httpGet<ApiResponse<SesionEvaluadorDto>>(route(token), { auth: false })).data

export const aceptarInvitacion = async (token: string) =>
  (await httpPost<ApiResponse<SesionEvaluadorDto>>(route(token, '/aceptar'), undefined, { auth: false })).data

export interface DeclinarInvitacionPayload {
  motivo?: string
  nombreSugerido?: string
  correoSugerido?: string
}

export const declinarInvitacion = async (token: string, payload: DeclinarInvitacionPayload = {}) =>
  (
    await httpPost<ApiResponse<SesionEvaluadorDto>>(
      route(token, '/declinar'),
      payload,
      { auth: false },
    )
  ).data

export const descargarDocumentoEvaluacion = async (token: string) =>
  (await httpGet<ApiResponse<DocumentoEvaluacionDto>>(route(token, '/documento'), { auth: false })).data

export const descargarCartaRespuestas = async (token: string) =>
  (await httpGet<ApiResponse<DocumentoEvaluacionDto>>(route(token, '/carta-respuestas'), { auth: false })).data

export const descargarRubricaEvaluacion = async (token: string) =>
  (await httpGet<ApiResponse<DocumentoEvaluacionDto>>(route(token, '/rubrica'), { auth: false })).data

export const descargarRubricaDeEvaluacion = async (token: string, evaluacionId: number) =>
  (await httpGet<ApiResponse<DocumentoEvaluacionDto>>(route(token, `/evaluaciones/${evaluacionId}/rubrica`), { auth: false })).data

export const registrarEvaluacion = async (
  token: string,
  payload: RegistrarEvaluacionPayload,
) => {
  await httpPost<unknown>(route(token, '/evaluacion'), payload, { auth: false })

  return getSesionEvaluador(token)
}
