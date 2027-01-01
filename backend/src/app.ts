import express from 'express'
import helmet from 'helmet'
import { errorHandler, notFound } from './middleware/errors.js'
import { healthRoutes } from './modules/health/health.routes.js'

/** Kept apart from server.ts so tests can use the app without opening a port. */
export function createApp() {
  const app = express()
  app.use(helmet())
  app.use(express.json({ limit: '1mb' }))

  app.use('/api/health', healthRoutes)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
