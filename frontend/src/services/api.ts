import type { PageMeta } from '@checklist/shared'
import axios, { isAxiosError } from 'axios'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { toast } from 'react-toastify'
import { getToken } from '@/lib/session'

/** The shape of every successful API response. */
export interface ApiResponse<T> {
  success: true
  message: string
  data: T
}
export interface ListResponse<T> extends ApiResponse<T[]> {
  meta: PageMeta
}
export interface ListParams {
  page?: number
  pageSize?: number
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

/** Vite forwards /api to the backend; see vite.config.ts. */
export const api = axios.create({ baseURL: '/api' })

let onSessionExpired = () => {}
export const setSessionExpiredHandler = (handler: () => void) => {
  onSessionExpired = handler
}

const bearer = (token: string | null) => (token ? `Bearer ${token}` : undefined)

api.interceptors.request.use((config) => {
  const header = bearer(getToken())
  if (header) config.headers.set('Authorization', header)
  return config
})

api.interceptors.response.use(undefined, (error: unknown) => {
  if (isAxiosError(error) && error.response?.status === 401 && error.config?.url !== '/auth/login') {
    // A late reply to an earlier session must not end the current one.
    const sent = error.config?.headers.get('Authorization') ?? undefined
    if (sent === bearer(getToken())) onSessionExpired()
  }
  return Promise.reject(error)
})

interface ApiError {
  message: string
  errors: { field: string; message: string }[]
}

export function readApiError(error: unknown): ApiError {
  const body: unknown = isAxiosError(error) ? error.response?.data : undefined
  if (body && typeof body === 'object' && 'message' in body && 'errors' in body) {
    return body as ApiError
  }
  return { message: 'The server could not be reached. Try again.', errors: [] }
}

/** Shows each error beside its field, and anything left over as a toast. */
export function showFormErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: Path<T>[],
) {
  const { message, errors } = readApiError(error)
  const known = errors.filter((e) => (fields as string[]).includes(e.field))
  known.forEach((e, index) =>
    setError(e.field as Path<T>, { message: e.message }, { shouldFocus: index === 0 }),
  )
  if (known.length === 0) toast.error(message)
}

/** Downloads a file. Errors still arrive as JSON, which has to be read out of the blob. */
export async function getBlob(url: string, params?: object): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(url, { params, responseType: 'blob' })
    return data
  } catch (error) {
    if (isAxiosError(error) && error.response?.data instanceof Blob) {
      error.response.data = await error.response.data
        .text()
        .then(JSON.parse)
        .catch(() => undefined)
    }
    throw error
  }
}
