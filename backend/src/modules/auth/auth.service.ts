import type { LoginInput, UserView } from '@checklist/shared'
import { HttpError } from '../../lib/http.js'
import { passwordMatches } from '../../lib/passwords.js'
import { prisma } from '../../lib/prisma.js'
import { userViewSelect } from '../users/users.view.js'
import { createToken } from './tokens.js'

export async function login({ email, password }: LoginInput) {
  const found = await prisma.user.findUnique({
    where: { email },
    select: { ...userViewSelect, passwordHash: true },
  })
  if (!(await passwordMatches(password, found?.passwordHash)) || !found) {
    throw new HttpError(401, 'The email or password is incorrect.')
  }
  // Said only after the password is proven, so it does not reveal who has an account.
  if (!found.isActive) {
    throw new HttpError(403, 'This account is inactive. Contact your admin.')
  }
  const { id, name, role, isActive, company } = found
  const user: UserView = { id, name, email, role, isActive, company }
  return { token: createToken(id), user }
}
