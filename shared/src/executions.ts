import { z } from 'zod'
import type { CompanyRef } from './accounts.js'
import { isUnanswered } from './answers.js'
import type { Question } from './questions.js'

export const EXECUTION_STATUSES = ['DRAFT', 'SUBMITTED'] as const
export type ExecutionStatus = (typeof EXECUTION_STATUSES)[number]

export const STATUS_LABELS: Record<ExecutionStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
}

export const startExecutionSchema = z.object({ templateId: z.uuid('Choose a checklist.') })

/** Question id to answer. Image and File questions are answered by uploading instead. */
export type Answers = Record<string, unknown>
export const answersSchema = z.object({ answers: z.record(z.string(), z.unknown()) })

export const isUploadQuestion = ({ type }: Question) => type === 'IMAGE' || type === 'FILE'

export interface AttachmentView {
  id: string
  questionId: string
  originalName: string
  mimeType: string
  /** Bytes */
  size: number
}

/** An execution in a list. */
export interface ExecutionSummary {
  id: string
  templateName: string
  company: CompanyRef
  executedBy: { id: string; name: string }
  status: ExecutionStatus
  startedAt: string
  submittedAt: string | null
  /** When it was submitted, or started if it is still a draft. */
  executionDate: string
  questionCount: number
  answeredCount: number
}

export interface ExecutionView extends ExecutionSummary {
  /** Frozen when the execution started. */
  questions: Question[]
  answers: Answers
  attachments: AttachmentView[]
}

/** What the reports can be filtered by: only things that have executions. */
export interface ExecutionFilterOptions {
  templates: { id: string; name: string; companyName: string }[]
  executors: { id: string; name: string }[]
}

const plainDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })

/** For a date without a time, YYYY-MM-DD, which belongs to no time zone. */
export const formatPlainDate = (date: string) => plainDate.format(new Date(`${date}T00:00:00Z`))

/** An answer as text, for the report and the PDF. Not for Image and File questions. */
export function formatAnswer(question: Question, value: unknown): string {
  if (isUnanswered(value)) return 'Not answered'
  if (question.type === 'BOOLEAN') return value ? 'Yes' : 'No'
  if (question.type === 'DATE') return formatPlainDate(String(value))
  return Array.isArray(value) ? value.join(', ') : String(value)
}
