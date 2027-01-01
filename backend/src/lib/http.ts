import type { PageMeta } from '@checklist/shared'
import type { Response } from 'express'
import { z } from 'zod'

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

/** An error about one field, which the form shows beside it. */
export const fieldError = (status: number, field: string, message: string) =>
  new HttpError(status, message, [{ field, message }])

/** Reads an id from the URL. A malformed id cannot match a record, so it is a plain 404. */
export function parseId(value: unknown, notFoundMessage: string): string {
  const id = z.uuid().safeParse(value)
  if (!id.success) throw new HttpError(404, notFoundMessage)
  return id.data
}

export function sendSuccess(
  res: Response,
  data: unknown,
  { message = 'OK', status = 200, meta }: { message?: string; status?: number; meta?: PageMeta } = {},
) {
  res.status(status).json({ success: true, message, data, meta })
}
