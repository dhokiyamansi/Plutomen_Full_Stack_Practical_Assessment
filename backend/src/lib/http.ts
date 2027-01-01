import type { Response } from 'express'

/** Field name or question id, and what is wrong with it. */
export interface FieldError {
  field: string
  message: string
}

/** Throw this from anywhere in a request to send a clean error response. */
export class HttpError extends Error {
  readonly status: number
  readonly errors: FieldError[]

  constructor(status: number, message: string, errors: FieldError[] = []) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

export interface PageMeta {
  page: number
  pageSize: number
  total: number
}

export function sendSuccess(
  res: Response,
  data: unknown,
  { message = 'OK', status = 200, meta }: { message?: string; status?: number; meta?: PageMeta } = {},
) {
  res.status(status).json({ success: true, message, data, meta })
}
