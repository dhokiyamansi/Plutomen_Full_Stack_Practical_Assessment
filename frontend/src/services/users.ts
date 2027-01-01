import type { CreateUserInput, UpdateUserInput, UserView } from '@checklist/shared'
import { api, type ApiResponse, type ListParams, type ListResponse } from './api'

export async function listUsers(params: ListParams & { companyId?: string }) {
  const { data } = await api.get<ListResponse<UserView>>('/users', { params })
  return data
}

export async function createUser(input: CreateUserInput) {
  const { data } = await api.post<ApiResponse<UserView>>('/users', input)
  return data
}

export async function updateUser(id: string, input: UpdateUserInput) {
  const { data } = await api.patch<ApiResponse<UserView>>(`/users/${id}`, input)
  return data
}
