import type {
  Answers,
  AttachmentView,
  ExecutionFilterOptions,
  ExecutionStatus,
  ExecutionSummary,
  ExecutionView,
} from '@checklist/shared'
import { api, getBlob, type ApiResponse, type ListParams, type ListResponse } from './api'

export interface ExecutionListParams extends ListParams {
  companyId?: string
  /** Included */
  from?: string
  /** Not included */
  to?: string
  templateId?: string
  executedById?: string
  status?: ExecutionStatus
}

export async function listExecutions(params: ExecutionListParams) {
  const { data } = await api.get<ListResponse<ExecutionSummary>>('/executions', { params })
  return data
}

export async function getFilterOptions(companyId: string | undefined) {
  const { data } = await api.get<ApiResponse<ExecutionFilterOptions>>('/executions/filters', {
    params: { companyId },
  })
  return data.data
}

export async function getExecution(id: string) {
  const { data } = await api.get<ApiResponse<ExecutionView>>(`/executions/${id}`)
  return data.data
}

export async function startExecution(templateId: string) {
  const { data } = await api.post<ApiResponse<ExecutionView>>('/executions', { templateId })
  return data.data
}

export async function saveDraft(id: string, answers: Answers) {
  const { data } = await api.put<ApiResponse<ExecutionView>>(`/executions/${id}/draft`, { answers })
  return data
}

export async function submitExecution(id: string, answers: Answers) {
  const { data } = await api.post<ApiResponse<ExecutionView>>(`/executions/${id}/submit`, {
    answers,
  })
  return data
}

export async function uploadAttachment(executionId: string, questionId: string, file: File) {
  const form = new FormData()
  form.append('questionId', questionId)
  form.append('file', file)
  const { data } = await api.post<ApiResponse<AttachmentView>>(
    `/executions/${executionId}/attachments`,
    form,
  )
  return data.data
}

export async function deleteAttachment(id: string) {
  await api.delete(`/attachments/${id}`)
}

export const getAttachmentFile = (id: string) => getBlob(`/attachments/${id}`)

export const getReportPdf = (id: string) =>
  getBlob(`/executions/${id}/pdf`, {
    // So the times in the PDF match the ones on screen.
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })
