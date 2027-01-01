import type { UserView } from '@checklist/shared'
import { z } from 'zod'
import { fieldError, HttpError } from './http.js'
import { prisma } from './prisma.js'

const companyIdQuery = z.object({ companyId: z.uuid().optional() })

/**
 * The one place that decides which company a request may touch.
 * - Admin and User: always their own company. Any companyId they send is ignored.
 * - Super Admin: the company they chose, or undefined for all companies.
 *
 * Put the result in every query's `where`; Prisma skips an undefined filter.
 */
export function companyScope(user: UserView, requestedCompanyId?: string): string | undefined {
  if (user.role === 'SUPER_ADMIN') return requestedCompanyId
  // Without this, a user with no company would get undefined, meaning every company.
  if (!user.company) throw new HttpError(403, 'Your account has no company.')
  return user.company.id
}

/** companyScope for lists, where a Super Admin chooses with ?companyId=. */
export const companyScopeFromQuery = (user: UserView, query: unknown) =>
  companyScope(user, user.role === 'SUPER_ADMIN' ? companyIdQuery.parse(query).companyId : undefined)

/** For creating records, which must belong to exactly one existing company. */
export async function companyForNewRecord(
  user: UserView,
  requestedCompanyId?: string,
): Promise<string> {
  const companyId = companyScope(user, requestedCompanyId)
  if (!companyId) throw fieldError(400, 'companyId', 'Choose a company.')
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true },
  })
  if (!company) throw fieldError(400, 'companyId', 'This company does not exist.')
  return companyId
}
