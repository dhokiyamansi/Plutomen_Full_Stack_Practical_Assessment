import {
  EXECUTION_STATUSES,
  isUnanswered,
  isUploadQuestion,
  listQuerySchema,
  validateAnswers,
  type Answers,
  type ExecutionFilterOptions,
  type ExecutionView,
  type UserView,
  type ValidationMode,
} from '@checklist/shared'
import { z } from 'zod'
import type { Prisma } from '../../generated/prisma/client.js'
import { HttpError } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'
import { readStoredQuestion } from '../../lib/questions.js'
import { companyScope } from '../../lib/scope.js'
import { EXECUTION_NOT_FOUND, lockOwnDraft, visibleTo } from './access.js'
import { readQuestions, summarySelect, toSummary, toView, viewSelect } from './executions.view.js'

const moment = z.iso.datetime({ offset: true }).transform((text) => new Date(text))

export const executionListQuery = listQuerySchema(
  ['executionDate', 'templateName', 'executedBy', 'status'],
  { sortBy: 'executionDate', sortOrder: 'desc' },
).extend({
  // Exact moments, because only the browser knows when the user's day starts and ends.
  from: moment.optional(),
  /** Not included itself, so a whole day ends at the start of the next one. */
  to: moment.optional(),
  templateId: z.uuid().optional(),
  executedById: z.uuid().optional(),
  status: z.enum(EXECUTION_STATUSES).optional(),
})

export async function listExecutions(
  user: UserView,
  companyId: string | undefined,
  query: z.infer<typeof executionListQuery>,
) {
  const { page, pageSize, search, sortBy, sortOrder, from, to, templateId, status } = query
  const where: Prisma.ExecutionWhereInput = {
    templateId,
    status,
    executionDate: { gte: from, lt: to },
    ...(search && {
      OR: [
        { templateName: { contains: search, mode: 'insensitive' } },
        { executedBy: { name: { contains: search, mode: 'insensitive' } } },
      ],
    }),
    // An AND, so the filter can only narrow down what the user may see.
    AND: [visibleTo(user, companyId), { executedById: query.executedById }],
  }
  const [rows, total] = await prisma.$transaction([
    prisma.execution.findMany({
      where,
      select: summarySelect,
      orderBy: [
        sortBy === 'executedBy' ? { executedBy: { name: sortOrder } } : { [sortBy]: sortOrder },
        { id: 'asc' },
      ],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.execution.count({ where }),
  ])
  return { executions: rows.map(toSummary), meta: { page, pageSize, total } }
}

/** Includes deleted templates and inactive users, because their reports are still there. */
export async function listFilterOptions(
  user: UserView,
  companyId: string | undefined,
): Promise<ExecutionFilterOptions> {
  const executions = { some: visibleTo(user, companyId) }
  const [templates, executors] = await prisma.$transaction([
    prisma.template.findMany({
      where: { executions },
      select: { id: true, name: true, company: { select: { name: true } } },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    }),
    prisma.user.findMany({
      where: { executions },
      select: { id: true, name: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    }),
  ])
  return {
    templates: templates.map(({ id, name, company }) => ({ id, name, companyName: company.name })),
    executors,
  }
}

export async function getExecution(user: UserView, id: string): Promise<ExecutionView> {
  const row = await prisma.execution.findFirst({
    where: { id, ...visibleTo(user) },
    select: viewSelect,
  })
  if (!row) throw new HttpError(404, EXECUTION_NOT_FOUND)
  return toView(row)
}

/** Starts a draft with its own copy of the template's questions. */
export async function startExecution(user: UserView, templateId: string): Promise<ExecutionView> {
  return prisma.$transaction(
    async (tx) => {
      const template = await tx.template.findFirst({
        where: { id: templateId, companyId: companyScope(user), deletedAt: null },
        include: { items: { orderBy: { order: 'asc' } } },
      })
      if (!template) throw new HttpError(404, 'This checklist is no longer available.')
      const row = await tx.execution.create({
        data: {
          companyId: template.companyId,
          templateId,
          executedById: user.id,
          templateName: template.name,
          questions: template.items.map(readStoredQuestion),
          ...sameMoment('startedAt'),
        },
        select: viewSelect,
      })
      return toView(row)
    },
    // The name and questions must come from the same version of the template.
    { isolationLevel: 'RepeatableRead' },
  )
}

/** The database requires executionDate to equal the date it is taken from. */
function sameMoment<K extends 'startedAt' | 'submittedAt'>(field: K) {
  const now = new Date()
  return { [field]: now, executionDate: now } as Record<K | 'executionDate', Date>
}

export const saveDraft = (user: UserView, id: string, answers: Answers) =>
  saveAnswers(user, id, answers, 'draft')

/** Saves the answers and the status together, or neither. */
export const submitExecution = (user: UserView, id: string, answers: Answers) =>
  saveAnswers(user, id, answers, 'submit')

async function saveAnswers(
  user: UserView,
  id: string,
  answers: Answers,
  mode: ValidationMode,
): Promise<ExecutionView> {
  return prisma.$transaction(async (tx) => {
    await lockOwnDraft(tx, user, id)
    const { questions: stored, attachments } = await tx.execution.findUniqueOrThrow({
      where: { id },
      select: {
        questions: true,
        attachments: { select: { questionId: true, mimeType: true, size: true } },
      },
    })
    const questions = readQuestions(stored)

    const errors = validateAnswers(
      questions,
      // Files always come from the uploads, never from what the browser says about them.
      { ...answers, ...Object.fromEntries(attachments.map((a) => [a.questionId, a])) },
      mode,
    )
    for (const question of questions) {
      if (isUploadQuestion(question) && !isUnanswered(answers[question.id])) {
        errors[question.id] = 'Upload the file instead of sending it as an answer.'
      }
    }
    if (Object.keys(errors).length > 0) {
      throw new HttpError(
        400,
        'Check the marked answers.',
        Object.entries(errors).map(([field, message]) => ({ field, message })),
      )
    }

    await tx.answer.deleteMany({ where: { executionId: id } })
    await tx.answer.createMany({
      data: Object.entries(answers)
        .filter(([, value]) => !isUnanswered(value))
        .map(([questionId, value]) => ({
          executionId: id,
          questionId,
          value: value as Prisma.InputJsonValue,
        })),
    })
    const row = await tx.execution.update({
      where: { id },
      data: mode === 'submit' ? { status: 'SUBMITTED', ...sameMoment('submittedAt') } : {},
      select: viewSelect,
    })
    return toView(row)
  })
}
