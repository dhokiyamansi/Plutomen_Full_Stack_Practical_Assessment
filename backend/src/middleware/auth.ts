import type { Role, UserView } from '@checklist/shared'
import type { Request, RequestHandler } from 'express'
import { HttpError } from '../lib/http.js'
import { prisma } from '../lib/prisma.js'
import { readToken } from '../modules/auth/tokens.js'
import { userViewSelect } from '../modules/users/users.view.js'

const usersByRequest = new WeakMap<Request, UserView>()

/** The signed-in user. Only for routes behind requireLogin. */
export function currentUser(req: Request): UserView {
  const user = usersByRequest.get(req)
  if (!user) throw new Error('currentUser was used on a route without requireLogin')
  return user
}

/**
 * Reads the user from the database every time, so deactivating someone or
 * changing their role takes effect on their next request.
 */
export const requireLogin: RequestHandler = async (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? []
  const userId = scheme === 'Bearer' && token ? readToken(token) : null
  const user =
    userId && (await prisma.user.findUnique({ where: { id: userId }, select: userViewSelect }))
  if (!user || !user.isActive) throw new HttpError(401, 'Sign in to continue.')
  usersByRequest.set(req, user)
  next()
}

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!roles.includes(currentUser(req).role)) {
      throw new HttpError(403, 'You do not have access to this.')
    }
    next()
  }
