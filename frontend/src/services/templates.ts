import type {
  CreateTemplateInput,
  TemplateSummary,
  TemplateView,
  UpdateTemplateInput,
} from '@checklist/shared'
import { api, type ApiResponse, type ListParams, type ListResponse } from './api'

export async function listTemplates(params: ListParams & { companyId?: string }) {
  const { data } = await api.get<ListResponse<TemplateSummary>>('/templates', { params })
  return data
}

export async function getTemplate(id: string) {
  const { data } = await api.get<ApiResponse<TemplateView>>(`/templates/${id}`)
  return data.data
}

export async function createTemplate(input: CreateTemplateInput) {
  const { data } = await api.post<ApiResponse<TemplateView>>('/templates', input)
  return data
}

export async function updateTemplate(id: string, input: UpdateTemplateInput) {
  const { data } = await api.put<ApiResponse<TemplateView>>(`/templates/${id}`, input)
  return data
}

export async function deleteTemplate(id: string) {
  const { data } = await api.delete<ApiResponse<null>>(`/templates/${id}`)
  return data
}
