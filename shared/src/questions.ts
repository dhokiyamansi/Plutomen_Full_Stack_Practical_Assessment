import { z } from 'zod'
import { DOCUMENT_FILE_TYPES, IMAGE_FILE_TYPES, MAX_UPLOAD_MB } from './files.js'

const wholeNumber = z.int('Enter a whole number.')
const isoDate = z.iso.date('Enter a valid date.')

/** True unless both limits are set and the wrong way round. */
const inOrder = <T extends number | string>(min?: T, max?: T) =>
  min === undefined || max === undefined || min <= max

const options = z
  .array(z.string().trim().min(1, 'An option cannot be empty.').max(200))
  .min(2, 'Add at least two options.')
  .max(100, 'Use no more than 100 options.')
  .refine((list) => new Set(list).size === list.length, 'Each option must be different.')

const upload = <const T extends readonly [string, ...string[]]>(types: T) =>
  z.strictObject({
    allowedTypes: z.array(z.enum(types)).min(1, 'Choose at least one file type.'),
    maxSizeMb: z
      .number('Enter a size in MB.')
      .positive('Enter a size above 0.')
      .max(MAX_UPLOAD_MB, `Use ${MAX_UPLOAD_MB} MB or less.`),
  })

/** The rules a template may set, one entry per question type. */
export const configSchemas = {
  TEXT: z
    .strictObject({
      minLength: wholeNumber.min(0, 'Use 0 or more.').optional(),
      maxLength: wholeNumber.min(1, 'Use 1 or more.').optional(),
    })
    .refine((c) => inOrder(c.minLength, c.maxLength), 'The minimum is larger than the maximum.'),
  NUMBER: z
    .strictObject({ min: z.number().optional(), max: z.number().optional() })
    .refine((c) => inOrder(c.min, c.max), 'The minimum is larger than the maximum.'),
  BOOLEAN: z.strictObject({}),
  SINGLE_SELECT: z.strictObject({ options }),
  MULTI_SELECT: z.strictObject({ options }),
  DATE: z
    .strictObject({ min: isoDate.optional(), max: isoDate.optional() })
    .refine((c) => inOrder(c.min, c.max), 'The earliest date is after the latest date.'),
  IMAGE: upload(IMAGE_FILE_TYPES),
  FILE: upload(DOCUMENT_FILE_TYPES),
}

export type QuestionType = keyof typeof configSchemas
export type QuestionConfig<T extends QuestionType> = z.infer<(typeof configSchemas)[T]>

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  TEXT: 'Text',
  NUMBER: 'Number',
  BOOLEAN: 'Yes / No',
  SINGLE_SELECT: 'Single select',
  MULTI_SELECT: 'Multi select',
  DATE: 'Date',
  IMAGE: 'Image',
  FILE: 'File',
}

const contentOf = <T extends QuestionType>(type: T) =>
  z.object({
    label: z.string().trim().min(1, 'Enter the question.').max(300),
    type: z.literal(type),
    required: z.boolean(),
    config: configSchemas[type],
  })

const stored = <T extends QuestionType>(type: T) =>
  contentOf(type).extend({ id: z.uuid(), order: z.int().min(0) })

/** One question, as stored in a template and frozen into each execution. */
export const questionSchema = z.discriminatedUnion('type', [
  stored('TEXT'),
  stored('NUMBER'),
  stored('BOOLEAN'),
  stored('SINGLE_SELECT'),
  stored('MULTI_SELECT'),
  stored('DATE'),
  stored('IMAGE'),
  stored('FILE'),
])
export type Question = z.infer<typeof questionSchema>

// No order: a question's place in the list is its order.
const input = <T extends QuestionType>(type: T) =>
  contentOf(type).extend({ id: z.uuid().optional() })

/** One question, as sent when saving a template. New questions have no id. */
export const questionInputSchema = z.discriminatedUnion('type', [
  input('TEXT'),
  input('NUMBER'),
  input('BOOLEAN'),
  input('SINGLE_SELECT'),
  input('MULTI_SELECT'),
  input('DATE'),
  input('IMAGE'),
  input('FILE'),
])
export type QuestionInput = z.infer<typeof questionInputSchema>
