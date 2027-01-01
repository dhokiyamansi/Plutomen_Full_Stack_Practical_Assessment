import { z } from 'zod'
import { FILE_TYPES, type FileType } from './files.js'
import type { Question, QuestionConfig, QuestionType } from './questions.js'

/** What the validator needs to know about an uploaded file. Size is in bytes. */
export interface UploadedFile {
  mimeType: string
  size: number
}

/**
 * - `draft`: answers may be missing or outside their limits, but must be the right kind of data.
 * - `submit`: everything is checked.
 */
export type ValidationMode = 'draft' | 'submit'

/** Question id to error message. Empty when every answer is valid. */
export type AnswerErrors = Record<string, string>

/** Each check returns an error message, or null when the value is fine. */
interface AnswerRules<Config, Value> {
  /** Is it the right kind of data? Always checked. */
  isKind: (value: unknown, config: Config) => value is Value
  kindError: string
  /** Is it within the template's limits? Checked on submit, or always if `alwaysCheckLimits`. */
  limitError?: (value: Value, config: Config) => string | null
  alwaysCheckLimits?: boolean
}

interface AnswerValues {
  TEXT: string
  NUMBER: number
  BOOLEAN: boolean
  SINGLE_SELECT: string
  MULTI_SELECT: string[]
  DATE: string
  IMAGE: UploadedFile
  FILE: UploadedFile
}

const isString = (value: unknown): value is string => typeof value === 'string'
const isDate = (value: unknown): value is string => z.iso.date().safeParse(value).success
const isUploadedFile = (value: unknown): value is UploadedFile =>
  z.object({ mimeType: z.string(), size: z.int().min(0) }).safeParse(value).success

const uploadRules: AnswerRules<{ allowedTypes: FileType[]; maxSizeMb: number }, UploadedFile> = {
  isKind: isUploadedFile,
  kindError: 'Upload a file.',
  alwaysCheckLimits: true,
  limitError: (file, { allowedTypes, maxSizeMb }) => {
    if (!allowedTypes.some((type) => FILE_TYPES[type].mimeType === file.mimeType)) {
      return `This file type is not allowed. Use ${allowedTypes.join(' or ')}.`
    }
    if (file.size === 0) return 'This file is empty.'
    if (file.size > maxSizeMb * 1024 * 1024) return `The file must be ${maxSizeMb} MB or smaller.`
    return null
  },
}

/** One entry per question type. Adding a type means adding its entry here. */
const answerRules: { [T in QuestionType]: AnswerRules<QuestionConfig<T>, AnswerValues[T]> } = {
  TEXT: {
    isKind: isString,
    kindError: 'Enter text.',
    limitError: (value, { minLength, maxLength }) => {
      if (minLength !== undefined && value.length < minLength) {
        return `Enter at least ${minLength} characters.`
      }
      if (maxLength !== undefined && value.length > maxLength) {
        return `Enter no more than ${maxLength} characters.`
      }
      return null
    },
  },
  NUMBER: {
    isKind: (value): value is number => typeof value === 'number' && Number.isFinite(value),
    kindError: 'Enter a number.',
    limitError: (value, { min, max }) => {
      if (min !== undefined && value < min) return `Enter ${min} or more.`
      if (max !== undefined && value > max) return `Enter ${max} or less.`
      return null
    },
  },
  BOOLEAN: {
    isKind: (value): value is boolean => typeof value === 'boolean',
    kindError: 'Choose Yes or No.',
  },
  SINGLE_SELECT: {
    isKind: (value, { options }): value is string => isString(value) && options.includes(value),
    kindError: 'Choose one of the options.',
  },
  MULTI_SELECT: {
    isKind: (value, { options }): value is string[] =>
      Array.isArray(value) &&
      value.every((item) => options.includes(item)) &&
      new Set(value).size === value.length,
    kindError: 'Choose from the options.',
  },
  DATE: {
    isKind: isDate,
    kindError: 'Enter a valid date.',
    // YYYY-MM-DD strings sort in date order.
    limitError: (value, { min, max }) => {
      if (min !== undefined && value < min) return `Choose ${min} or later.`
      if (max !== undefined && value > max) return `Choose ${max} or earlier.`
      return null
    },
  },
  IMAGE: uploadRules,
  FILE: uploadRules,
}

/** `false` and `0` are answers; blank text and an empty selection are not. */
export function isUnanswered(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  return Array.isArray(value) && value.length === 0
}

/** Returns an error message, or null when the answer is valid. */
export function validateAnswer(
  question: Question,
  value: unknown,
  mode: ValidationMode,
): string | null {
  if (isUnanswered(value)) {
    return question.required && mode === 'submit' ? 'This question is mandatory.' : null
  }
  // TypeScript cannot link a question's type to its rules across the union; the schema guarantees it.
  const rules = answerRules[question.type] as AnswerRules<Question['config'], unknown>
  if (!rules.isKind(value, question.config)) return rules.kindError
  if (mode === 'draft' && !rules.alwaysCheckLimits) return null
  return rules.limitError?.(value, question.config) ?? null
}

/** Validates a whole checklist. Answers to unknown questions are reported too. */
export function validateAnswers(
  questions: Question[],
  answers: Readonly<Record<string, unknown>>,
  mode: ValidationMode,
): AnswerErrors {
  const errors: AnswerErrors = {}
  for (const question of questions) {
    const error = validateAnswer(question, answers[question.id], mode)
    if (error) errors[question.id] = error
  }
  const known = new Set(questions.map((question) => question.id))
  for (const id of Object.keys(answers)) {
    if (!known.has(id)) errors[id] = 'This question is not part of the checklist.'
  }
  return errors
}
