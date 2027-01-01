import type {
  Answers,
  AttachmentView,
  ExecutionSummary,
  ExecutionView,
  Question,
} from '@checklist/shared'
import type { Prisma } from '../../generated/prisma/client.js'
import { readStoredQuestion } from '../../lib/questions.js'

/** The attachment fields the API returns (AttachmentView). Leaves out the name on disk. */
export const attachmentSelect = {
  id: true,
  questionId: true,
  originalName: true,
  mimeType: true,
  size: true,
} satisfies Prisma.AttachmentSelect

export const summarySelect = {
  id: true,
  templateName: true,
  status: true,
  questions: true,
  startedAt: true,
  submittedAt: true,
  executionDate: true,
  company: { select: { id: true, name: true } },
  executedBy: { select: { id: true, name: true } },
  _count: { select: { answers: true, attachments: true } },
} satisfies Prisma.ExecutionSelect

export const viewSelect = {
  ...summarySelect,
  answers: { select: { questionId: true, value: true } },
  attachments: { select: attachmentSelect },
} satisfies Prisma.ExecutionSelect

type SummaryRow = Prisma.ExecutionGetPayload<{ select: typeof summarySelect }>
type ViewRow = Prisma.ExecutionGetPayload<{ select: typeof viewSelect }>

export function readQuestions(stored: Prisma.JsonValue): Question[] {
  if (!Array.isArray(stored)) throw new Error('Stored questions are not a list')
  return stored.map(readStoredQuestion)
}

export const toSummary = (row: SummaryRow): ExecutionSummary => ({
  id: row.id,
  templateName: row.templateName,
  company: row.company,
  executedBy: row.executedBy,
  status: row.status,
  startedAt: row.startedAt.toISOString(),
  submittedAt: row.submittedAt?.toISOString() ?? null,
  executionDate: row.executionDate.toISOString(),
  questionCount: Array.isArray(row.questions) ? row.questions.length : 0,
  answeredCount: row._count.answers + row._count.attachments,
})

export const toView = (row: ViewRow): ExecutionView => ({
  ...toSummary(row),
  questions: readQuestions(row.questions),
  answers: Object.fromEntries(row.answers.map((a) => [a.questionId, a.value])) as Answers,
  attachments: row.attachments satisfies AttachmentView[],
})
