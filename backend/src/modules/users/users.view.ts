import type { Prisma } from '../../generated/prisma/client.js'

/** The user fields the API returns (UserView). Never includes the password hash. */
export const userViewSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  company: { select: { id: true, name: true } },
} satisfies Prisma.UserSelect
