import type { Question, QuestionConfig, QuestionInput, QuestionType } from '@checklist/shared'

/** A question being edited. The key identifies it even before it has an id. */
export type DraftQuestion = QuestionInput & { key: string }

export interface TemplateDraft {
  companyId?: string
  name: string
  description: string
  items: DraftQuestion[]
}

const defaultConfigs: { [T in QuestionType]: QuestionConfig<T> } = {
  TEXT: { maxLength: 200 },
  NUMBER: {},
  BOOLEAN: {},
  SINGLE_SELECT: { options: ['Option 1', 'Option 2'] },
  MULTI_SELECT: { options: ['Option 1', 'Option 2'] },
  DATE: {},
  IMAGE: { allowedTypes: ['JPG', 'PNG'], maxSizeMb: 5 },
  FILE: { allowedTypes: ['PDF', 'DOCX'], maxSizeMb: 10 },
}

// Type and config come from the same entry, which TypeScript cannot see across the union.
const contentFor = (type: QuestionType) =>
  ({ type, config: defaultConfigs[type] }) as Pick<DraftQuestion, 'type' | 'config'>

export const newQuestion = (type: QuestionType) =>
  ({
    key: crypto.randomUUID(),
    label: '',
    required: true,
    ...contentFor(type),
  }) as DraftQuestion

/** Rules belong to a type, so changing the type starts them again. */
export const changeType = (question: DraftQuestion, type: QuestionType) =>
  ({ ...question, ...contentFor(type) }) as DraftQuestion

export const toDraftQuestion = (question: Question): DraftQuestion => ({
  ...question,
  key: question.id,
})

/** As the user filling in the checklist would get it. */
export const toPreviewQuestion = (draft: DraftQuestion, order: number): Question => ({
  ...draft,
  id: draft.key,
  order,
  label: draft.label || 'Your question will appear here',
})

/**
 * Options are typed one per line, so blank lines are dropped before saving.
 * The schema then removes the key.
 */
export function toInput(question: DraftQuestion): QuestionInput {
  if (question.type !== 'SINGLE_SELECT' && question.type !== 'MULTI_SELECT') return question
  const options = question.config.options.map((option) => option.trim()).filter(Boolean)
  return { ...question, config: { options } }
}

/**
 * Error messages by place: `name`, `items`, or `<question key>.config.options`.
 * Using the key, not the position, keeps errors with their question when it moves.
 */
export type DraftErrors = Record<string, string>

/** `field` is a path such as items.2.config.min, from either the schema or the API. */
export function toDraftErrors(
  errors: { field: string; message: string }[],
  items: DraftQuestion[],
): DraftErrors {
  const result: DraftErrors = {}
  for (const { field, message } of errors) {
    const place = field.replace(/^items\.(\d+)/, (path, index) => items[Number(index)]?.key ?? path)
    result[place] ??= message
  }
  return result
}

/** The error at a place, or at something inside it, such as one of the options. */
export const errorAt = (errors: DraftErrors, place: string): string | undefined =>
  errors[place] ?? Object.entries(errors).find(([key]) => key.startsWith(`${place}.`))?.[1]

export const withoutErrorsAt = (errors: DraftErrors, place: string): DraftErrors =>
  Object.fromEntries(
    Object.entries(errors).filter(([key]) => key !== place && !key.startsWith(`${place}.`)),
  )
