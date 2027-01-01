import { z } from 'zod'
import type { CompanyRef } from './accounts.js'
import { questionInputSchema, type Question } from './questions.js'

export const MAX_QUESTIONS = 200

const fields = {
  name: z.string().trim().min(1, 'Enter a checklist name.').max(150),
  description: z.string().trim().max(1000).default(''),
  /** In the order they are asked. */
  items: z
    .array(questionInputSchema)
    .min(1, 'Add at least one question.')
    .max(MAX_QUESTIONS, `Use no more than ${MAX_QUESTIONS} questions.`)
    .refine((items) => {
      const ids = items.flatMap(({ id }) => id ?? [])
      return new Set(ids).size === ids.length
    }, 'The same question appears twice.'),
}

export const createTemplateSchema = z.object({
  /** Needed from a Super Admin. Ignored for an Admin, who always uses their own company. */
  companyId: z.uuid('Choose a company.').optional(),
  ...fields,
})
export type CreateTemplateInput = z.infer<typeof createTemplateSchema>

/** Replaces the whole template. Questions left out are removed. It stays in its company. */
export const updateTemplateSchema = z.object(fields)
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>

/** A template in a list. */
export interface TemplateSummary {
  id: string
  name: string
  description: string
  company: CompanyRef
  createdByName: string
  questionCount: number
  createdAt: string
  updatedAt: string
}

export interface TemplateView extends TemplateSummary {
  items: Question[]
}
