import { questionSchema, type Question } from '@checklist/shared'

/**
 * Turns a stored question into a typed one. Rules are checked before saving, so a
 * failure here is a bug in our data, not something the user can fix.
 */
export function readStoredQuestion(stored: unknown): Question {
  const result = questionSchema.safeParse(stored)
  if (!result.success) {
    throw new Error('A stored question does not match its schema', { cause: result.error })
  }
  return result.data
}
