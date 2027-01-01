import type { UserView } from '@checklist/shared'
import type { Prisma } from '../../generated/prisma/client.js'
import { HttpError } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'
import { companyScope } from '../../lib/scope.js'

export const EXECUTION_NOT_FOUND = 'Execution not found.'

/** Which executions someone may see: their company's, and for a User only their own. */
export const visibleTo = (user: UserView, requestedCompanyId?: string) =>
  ({
    companyId: companyScope(user, requestedCompanyId),
    executedById: user.role === 'USER' ? user.id : undefined,
  }) satisfies Prisma.ExecutionWhereInput

/** Throws unless this is the user's own draft. Everyone else can only read. */
export async function assertOwnDraft(
  user: UserView,
  id: string,
  db: Prisma.TransactionClient = prisma,
): Promise<void> {
  const execution = await db.execution.findFirst({
    where: { id, ...visibleTo(user) },
    select: { status: true, executedById: true },
  })
  if (!execution) throw new HttpError(404, EXECUTION_NOT_FOUND)
  if (execution.status === 'SUBMITTED') {
    throw new HttpError(409, 'This checklist is already submitted and cannot be changed.')
  }
  if (execution.executedById !== user.id) {
    throw new HttpError(403, 'Only the person who started this draft can change it.')
  }
}

/**
 * Locks the draft until the transaction ends. Every change starts with this, so nothing
 * can be added while the same draft is being submitted from somewhere else.
 */
export async function lockOwnDraft(
  tx: Prisma.TransactionClient,
  user: UserView,
  id: string,
): Promise<void> {
  await tx.$queryRaw`SELECT 1 FROM "Execution" WHERE "id" = ${id}::uuid FOR UPDATE`
  await assertOwnDraft(user, id, tx)
}
