import axios from 'axios'

/** The shape of every successful API response. */
export interface ApiResponse<T> {
  success: true
  message: string
  data: T
  meta?: { page: number; pageSize: number; total: number }
}

/** Vite forwards /api to the backend; see vite.config.ts. */
export const api = axios.create({ baseURL: '/api' })
