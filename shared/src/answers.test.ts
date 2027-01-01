import { describe, expect, it } from 'vitest'
import { validateAnswer, validateAnswers } from './answers.js'
import { questionSchema, type Question, type QuestionType } from './questions.js'

const ID = '7f1f6a0e-3a53-4c55-9a40-0d3f2f2f0a01'

const make = (type: QuestionType, config: object = {}, required = true): Question =>
  questionSchema.parse({ id: ID, label: 'Question', type, required, order: 0, config })

const options = { options: ['Good', 'Bad'] }
const image = { allowedTypes: ['JPG', 'PNG'], maxSizeMb: 1 }
const pdf = { allowedTypes: ['PDF'], maxSizeMb: 1 }
const MB = 1024 * 1024

// type, config, valid answers, wrong kind (rejected always), outside limits (rejected on submit)
const cases: [QuestionType, object, unknown[], unknown[], unknown[]][] = [
  ['TEXT', { minLength: 2, maxLength: 4 }, ['ab', 'abcd'], [5, true], ['a', 'abcde']],
  ['NUMBER', { min: 0, max: 10 }, [0, 10, 2.5], ['5', NaN, Infinity], [-1, 11]],
  ['BOOLEAN', {}, [true, false], ['yes', 0], []],
  ['SINGLE_SELECT', options, ['Good'], ['Other', ['Good'], 1], []],
  ['MULTI_SELECT', options, [['Good'], ['Good', 'Bad']], ['Good', ['Other'], ['Good', 'Good']], []],
  [
    'DATE',
    { min: '2026-01-01', max: '2026-12-31' },
    ['2026-01-01', '2026-12-31'],
    ['2026-02-30', '01/02/2026', 5],
    ['2025-12-31', '2027-01-01'],
  ],
]

describe.each(cases)('%s', (type, config, valid, wrongKind, outsideLimits) => {
  const question = make(type, config)

  it.each(valid.map((value) => [value]))('accepts %j', (value) => {
    expect(validateAnswer(question, value, 'submit')).toBeNull()
  })

  it.each(wrongKind.map((value) => [value]))('rejects %j even in a draft', (value) => {
    expect(validateAnswer(question, value, 'draft')).toEqual(expect.any(String))
    expect(validateAnswer(question, value, 'submit')).toEqual(expect.any(String))
  })

  it.each(outsideLimits.map((value) => [value]))('rejects %j only on submit', (value) => {
    expect(validateAnswer(question, value, 'draft')).toBeNull()
    expect(validateAnswer(question, value, 'submit')).toEqual(expect.any(String))
  })
})

describe.each([
  ['IMAGE', image, 'image/png'],
  ['FILE', pdf, 'application/pdf'],
] as const)('%s', (type, config, mimeType) => {
  const question = make(type, config)

  it('accepts an allowed type up to the size limit', () => {
    expect(validateAnswer(question, { mimeType, size: MB }, 'submit')).toBeNull()
  })

  it.each([
    ['the wrong type', { mimeType: 'text/html', size: 10 }],
    ['too large', { mimeType, size: MB + 1 }],
    ['empty', { mimeType, size: 0 }],
    ['not a file', 'photo.png'],
  ])('rejects a file that is %s, even in a draft', (_, value) => {
    expect(validateAnswer(question, value, 'draft')).toEqual(expect.any(String))
  })
})

describe('mandatory and optional', () => {
  it.each([[undefined], [null], [''], ['   '], [[]]])('treats %j as unanswered', (value) => {
    expect(validateAnswer(make('TEXT'), value, 'submit')).toBe('This question is mandatory.')
    expect(validateAnswer(make('TEXT'), value, 'draft')).toBeNull()
    expect(validateAnswer(make('TEXT', {}, false), value, 'submit')).toBeNull()
  })
})

describe('validateAnswers', () => {
  it('reports errors by question id, including unknown questions', () => {
    expect(validateAnswers([make('NUMBER', { max: 5 })], { [ID]: 9, other: 1 }, 'submit')).toEqual({
      [ID]: 'Enter 5 or less.',
      other: 'This question is not part of the checklist.',
    })
  })
})

describe('question rules', () => {
  it.each<[string, QuestionType, object]>([
    ['one option', 'SINGLE_SELECT', { options: ['Only'] }],
    ['repeated options', 'MULTI_SELECT', { options: ['A', 'A'] }],
    ['minimum above maximum', 'NUMBER', { min: 5, max: 1 }],
    ['lengths the wrong way round', 'TEXT', { minLength: 5, maxLength: 1 }],
    ['dates the wrong way round', 'DATE', { min: '2026-02-01', max: '2026-01-01' }],
    ['a document type on an image', 'IMAGE', { allowedTypes: ['PDF'], maxSizeMb: 1 }],
    ['an unknown setting', 'BOOLEAN', { min: 1 }],
  ])('rejects %s', (_, type, config) => {
    expect(() => make(type, config)).toThrow()
  })
})
