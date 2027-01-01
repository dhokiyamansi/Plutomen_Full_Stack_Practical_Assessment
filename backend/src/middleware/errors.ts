import { MAX_UPLOAD_MB } from '@checklist/shared'
import type { ErrorRequestHandler, RequestHandler } from 'express'
import { MulterError } from 'multer'
import { ZodError } from 'zod'
import { Prisma } from '../generated/prisma/client.js'
import { HttpError } from '../lib/http.js'

export const notFound: RequestHandler = (req) => {
  throw new HttpError(404, `No route for ${req.method} ${req.path}`)
}

function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error
  if (error instanceof ZodError) {
    return new HttpError(
      400,
      'Check the marked fields.',
      error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
    )
  }
  // Services check for duplicates first; this catches two requests racing each other.
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    return new HttpError(409, 'This record already exists.')
  }
  if (error instanceof MulterError) {
    return error.code === 'LIMIT_FILE_SIZE'
      ? new HttpError(413, `The file must be ${MAX_UPLOAD_MB} MB or smaller.`)
      : new HttpError(400, 'Send one file, in a form field named "file".')
  }
  // Errors from Express itself, such as malformed JSON or an oversized body.
  if (error instanceof Error && 'status' in error && 'expose' in error && error.expose === true) {
    return new HttpError(Number(error.status), error.message)
  }
  // Anything else is a bug: log it, and never show the details to the client.
  console.error(error)
  return new HttpError(500, 'Something went wrong. Try again.')
}

// Express recognises an error handler by its four parameters.
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)
  const { status, message, errors } = toHttpError(error)
  res.status(status).json({ success: false, message, errors })
}
