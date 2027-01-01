import { randomUUID } from 'node:crypto'
import {
  listQuerySchema,
  type CreateTemplateInput,
  type QuestionInput,
  type TemplateSummary,
  type TemplateView,
  type UpdateTemplateInput,
  type UserView,
} from '@checklist/shared'
import type { z } from 'zod'
import type { Prisma } from '../../generated/prisma/client.js'
import { fieldError, HttpError } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'
import { readStoredQuestion } from '../../lib/questions.js'
import { companyForNewRecord, companyScope } from '../../lib/scope.js'

export const templateListQuery = listQuerySchema(['name', 'createdAt', 'updatedAt'], {
  sortBy: 'createdAt',
  sortOrder: 'desc',
})

export const TEMPLATE_NOT_FOUND = 'Template not found.'

const summarySelect = {
  id: true,
  name: true,
  description: true,
  createdAt: true,
  updatedAt: true,
  company: { select: { id: true, name: true } },
  createdBy: { select: { name: true } },
  _count: { select: { items: true } },
} satisfies Prisma.TemplateSelect

const viewSelect = {
  ...summarySelect,
  items: { orderBy: { order: 'asc' } },
} satisfies Prisma.TemplateSelect

type SummaryRow = Prisma.TemplateGetPayload<{ select: typeof summarySelect }>
type ViewRow = Prisma.TemplateGetPayload<{ select: typeof viewSelect }>

const toSummary = (row: SummaryRow): TemplateSummary => ({
  id: row.id,
  name: row.name,
  description: row.description,
  company: row.company,
  createdByName: row.createdBy.name,
  questionCount: row._count.items,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
})

const toView = (row: ViewRow): TemplateView => ({
  ...toSummary(row),
  items: row.items.map(readStoredQuestion),
})

/** A template this user can reach: in their company scope, and not deleted. */
const reachable = (user: UserView, id: string) =>
  ({ id, companyId: companyScope(user), deletedAt: null }) satisfies Prisma.TemplateWhereInput

/** A question's place in the list becomes its order. */
const toRows = (items: QuestionInput[]) =>
  items.map(({ id = randomUUID(), label, type, required, config }, order) => ({
    id,
    label,
    type,
    required,
    config,
    order,
  }))

export async function listTemplates(
  companyId: string | undefined,
  { page, pageSize, search, sortBy, sortOrder }: z.infer<typeof templateListQuery>,
) {
  const where: Prisma.TemplateWhereInput = {
    companyId,
    deletedAt: null,
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ],
    }),
  }
  const [rows, total] = await prisma.$transaction([
    prisma.template.findMany({
      where,
      select: summarySelect,
      orderBy: [{ [sortBy]: sortOrder }, { id: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.template.count({ where }),
  ])
  return { templates: rows.map(toSummary), meta: { page, pageSize, total } }
}

export async function getTemplate(user: UserView, id: string): Promise<TemplateView> {
  const row = await prisma.template.findFirst({ where: reachable(user, id), select: viewSelect })
  if (!row) throw new HttpError(404, TEMPLATE_NOT_FOUND)
  return toView(row)
}

export async function createTemplate(
  user: UserView,
  { companyId: requestedCompanyId, name, description, items }: CreateTemplateInput,
): Promise<TemplateView> {
  const companyId = await companyForNewRecord(user, requestedCompanyId)
  // Ids are only for questions that already exist, so a new template never uses them.
  const rows = toRows(items.map((item) => ({ ...item, id: undefined })))
  const row = await prisma.template.create({
    data: {
      companyId,
      createdById: user.id,
      name,
      description,
      items: { createMany: { data: rows } },
    },
    select: viewSelect,
  })
  return toView(row)
}

/** Executions keep their own copy of the questions, so this only affects new ones. */
export async function updateTemplate(
  user: UserView,
  id: string,
  { name, description, items }: UpdateTemplateInput,
): Promise<TemplateView> {
  return prisma.$transaction(async (tx) => {
    // Updating the template first locks it, so two people saving at once take turns.
    const { count } = await tx.template.updateMany({
      where: reachable(user, id),
      data: { name, description },
    })
    if (count === 0) throw new HttpError(404, TEMPLATE_NOT_FOUND)

    const existing = await tx.templateItem.findMany({
      where: { templateId: id },
      select: { id: true },
    })
    const existingIds = new Set(existing.map((item) => item.id))
    items.forEach((item, index) => {
      if (item.id && !existingIds.has(item.id)) {
        throw fieldError(
          400,
          `items.${index}.id`,
          'This question is no longer in the template. Reload and try again.',
        )
      }
    })

    // Replacing every row is simpler than comparing them. Kept questions keep their ids.
    await tx.templateItem.deleteMany({ where: { templateId: id } })
    await tx.templateItem.createMany({
      data: toRows(items).map((row) => ({ ...row, templateId: id })),
    })
    return toView(await tx.template.findUniqueOrThrow({ where: { id }, select: viewSelect }))
  })
}

/** Hides the template. Its drafts, reports and PDFs keep working. */
export async function deleteTemplate(user: UserView, id: string): Promise<void> {
  const { count } = await prisma.template.updateMany({
    where: reachable(user, id),
    data: { deletedAt: new Date() },
  })
  if (count === 0) throw new HttpError(404, TEMPLATE_NOT_FOUND)
}
