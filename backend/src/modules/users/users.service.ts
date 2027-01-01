import {
  listQuerySchema,
  type CreateUserInput,
  type UpdateUserInput,
  type UserView,
} from '@checklist/shared'
import type { z } from 'zod'
import type { Prisma } from '../../generated/prisma/client.js'
import { HttpError } from '../../lib/http.js'
import { hashPassword } from '../../lib/passwords.js'
import { prisma } from '../../lib/prisma.js'
import { companyScope, requireCompanyScope } from '../../lib/scope.js'
import { userViewSelect } from './users.view.js'

export const userListQuery = listQuerySchema(['name', 'email', 'role', 'isActive', 'createdAt'], {
  sortBy: 'name',
  sortOrder: 'asc',
})

export async function listUsers(
  companyId: string | undefined,
  { page, pageSize, search, sortBy, sortOrder }: z.infer<typeof userListQuery>,
) {
  const where: Prisma.UserWhereInput = {
    companyId,
    role: { not: 'SUPER_ADMIN' },
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ],
    }),
  }
  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: userViewSelect,
      // The id breaks ties, so a row never shows up on two pages.
      orderBy: [{ [sortBy]: sortOrder }, { id: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count({ where }),
  ])
  return { users, meta: { page, pageSize, total } }
}

/** `field` is where the form shows the message. */
export async function assertEmailIsFree(email: string, field = 'email') {
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    const message = 'This email is already in use.'
    throw new HttpError(409, message, [{ field, message }])
  }
}

export async function createUser(actor: UserView, input: CreateUserInput): Promise<UserView> {
  const { password, companyId: requestedCompanyId, ...fields } = input
  const companyId = requireCompanyScope(actor, requestedCompanyId)
  if (!(await prisma.company.findUnique({ where: { id: companyId }, select: { id: true } }))) {
    const message = 'This company does not exist.'
    throw new HttpError(400, message, [{ field: 'companyId', message }])
  }
  await assertEmailIsFree(fields.email)
  return prisma.user.create({
    data: { ...fields, companyId, passwordHash: await hashPassword(password) },
    select: userViewSelect,
  })
}

export async function updateUser(
  actor: UserView,
  id: string,
  input: UpdateUserInput,
): Promise<UserView> {
  // The role filter also keeps the Super Admin out of reach, including from themselves.
  const where = { id, companyId: companyScope(actor), role: { not: 'SUPER_ADMIN' } } as const
  const user = await prisma.user.findFirst({ where, select: userViewSelect })
  if (!user) throw new HttpError(404, 'User not found.')

  if (user.id === actor.id) {
    if (input.isActive === false) throw new HttpError(403, 'You cannot deactivate your own account.')
    if (input.role && input.role !== user.role) {
      throw new HttpError(403, 'You cannot change your own role.')
    }
  }
  if (input.email && input.email !== user.email) await assertEmailIsFree(input.email)
  return prisma.user.update({ where, data: input, select: userViewSelect })
}
