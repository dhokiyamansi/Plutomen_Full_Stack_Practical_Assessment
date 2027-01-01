import express from 'express'
import helmet from 'helmet'
import { errorHandler, notFound } from './middleware/errors.js'
import { authRoutes } from './modules/auth/auth.routes.js'
import { companyRoutes } from './modules/companies/companies.routes.js'
import { attachmentRoutes } from './modules/executions/attachments.routes.js'
import { executionRoutes } from './modules/executions/executions.routes.js'
import { healthRoutes } from './modules/health/health.routes.js'
import { templateRoutes } from './modules/templates/templates.routes.js'
import { userRoutes } from './modules/users/users.routes.js'

/** Kept apart from server.ts so tests can use the app without opening a port. */
export function createApp() {
  const app = express()
  app.use(helmet())
  app.use(express.json({ limit: '1mb' }))

  app.use('/api/health', healthRoutes)
  app.use('/api/auth', authRoutes)
  app.use('/api/companies', companyRoutes)
  app.use('/api/users', userRoutes)
  app.use('/api/templates', templateRoutes)
  app.use('/api/executions', executionRoutes)
  app.use('/api/attachments', attachmentRoutes)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
