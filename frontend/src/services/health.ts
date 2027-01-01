import { api, type ApiResponse } from './api'

export async function getHealth() {
  const { data } = await api.get<ApiResponse<{ database: string }>>('/health')
  return data.data
}
