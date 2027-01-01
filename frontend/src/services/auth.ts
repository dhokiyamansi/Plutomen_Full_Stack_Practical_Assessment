import type { LoginInput, UserView } from '@checklist/shared'
import { api, type ApiResponse } from './api'

export async function login(input: LoginInput) {
  const { data } = await api.post<ApiResponse<{ token: string; user: UserView }>>(
    '/auth/login',
    input,
  )
  return data.data
}

export async function getMe() {
  const { data } = await api.get<ApiResponse<UserView>>('/auth/me')
  return data.data
}
