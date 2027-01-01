import { randomUUID } from 'node:crypto'
import { questionSchema, validateAnswers } from '@checklist/shared'
import { describe, expect, it } from 'vitest'
import { companies, SeedFile } from '../prisma/seed/data.js'

const templates = companies.flatMap((company) => company.templates)

describe.each(templates)('demo template: $name', (template) => {
  // Parsing throws if a question breaks the shared rules.
  const questions = template.questions.map((question, order) =>
    questionSchema.parse({ id: randomUUID(), order, ...question }),
  )

  it.each(template.executions)('$status by $by at $at is valid', (execution) => {
    const answers = Object.fromEntries(
      execution.answers.map((value, index) => [
        questions[index].id,
        value instanceof SeedFile ? { mimeType: value.mimeType, size: 1 } : value,
      ]),
    )
    const mode = execution.status === 'SUBMITTED' ? 'submit' : 'draft'
    expect(validateAnswers(questions, answers, mode)).toEqual({})
  })
})
