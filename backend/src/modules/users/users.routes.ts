import { createUserSchema, updateUserSchema } from '@checklist/shared'
import { Router } from 'express'
import { z } from 'zod'
import { HttpError, sendSuccess } from '../../lib/http.js'
import { companyScopeFromQuery } from '../../lib/scope.js'
import { currentUser, requireLogin, requireRole } from '../../middleware/auth.js'
import { createUser, listUsers, updateUser, userListQuery } from './users.service.js'

export const userRoutes = Router()
userRoutes.use(requireLogin, requireRole('SUPER_ADMIN', 'ADMIN'))

userRoutes.get('/', async (req, res) => {
  const companyId = companyScopeFromQuery(currentUser(req), req.query)
  const { users, meta } = await listUsers(companyId, userListQuery.parse(req.query))
  sendSuccess(res, users, { meta })
})

userRoutes.post('/', async (req, res) => {
  const user = await createUser(currentUser(req), createUserSchema.parse(req.body))
  sendSuccess(res, user, { status: 201, message: 'User added.' })
})

userRoutes.patch('/:id', async (req, res) => {
  const id = z.uuid().safeParse(req.params.id)
  if (!id.success) throw new HttpError(404, 'User not found.')
  const user = await updateUser(currentUser(req), id.data, updateUserSchema.parse(req.body))
  sendSuccess(res, user, { message: 'User updated.' })
})
