import { Router } from 'express'
import { sendSuccess } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'

export const healthRoutes = Router()

healthRoutes.get('/', async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`
  sendSuccess(res, { database: 'up' })
})
