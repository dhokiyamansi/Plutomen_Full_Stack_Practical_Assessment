import { loginSchema } from '@checklist/shared'
import { Router } from 'express'
import { sendSuccess } from '../../lib/http.js'
import { currentUser, requireLogin } from '../../middleware/auth.js'
import { login } from './auth.service.js'

export const authRoutes = Router()

authRoutes.post('/login', async (req, res) => {
  sendSuccess(res, await login(loginSchema.parse(req.body)), { message: 'Signed in.' })
})

authRoutes.get('/me', requireLogin, (req, res) => {
  sendSuccess(res, currentUser(req))
})
