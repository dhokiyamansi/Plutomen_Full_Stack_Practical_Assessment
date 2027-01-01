import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { ExecutionSummary, ExecutionView, QuestionInput } from '@checklist/shared'
import sharp from 'sharp'
import { beforeEach, describe, expect, it } from 'vitest'
import { env } from '../src/config/env.js'
import { prisma } from '../src/lib/prisma.js'
import { createReportPdf, describeReport } from '../src/modules/executions/report-pdf.js'
import { as, createWorld, type World } from './support/helpers.js'

const items: QuestionInput[] = [
  { label: 'Machine', type: 'TEXT', required: true, config: { minLength: 3 } },
  { label: 'Safe?', type: 'BOOLEAN', required: true, config: {} },
  { label: 'Photo', type: 'IMAGE', required: true, config: { allowedTypes: ['PNG'], maxSizeMb: 1 } },
  {
    label: 'Record',
    type: 'FILE',
    required: false,
    config: { allowedTypes: ['PDF', 'CSV', 'TXT', 'DOCX'], maxSizeMb: 1 },
  },
]
const png = await sharp({
  create: { width: 20, height: 10, channels: 4, background: '#2563eb80' },
})
  .png()
  .toBuffer()

let world: World
let templateA: string
beforeEach(async () => {
  world = await createWorld()
  const res = await as(world.adminA).post('/api/templates', { name: 'Check A', items })
  templateA = res.body.data.id
  await rm(env.uploadsDir, { recursive: true, force: true })
})

type Person = { token: string }
async function start(person: Person, templateId = templateA): Promise<ExecutionView> {
  const res = await as(person).post('/api/executions', { templateId })
  expect(res.status).toBe(201)
  return res.body.data
}
const url = (execution: { id: string }, rest = '') => `/api/executions/${execution.id}${rest}`
const uploadPhoto = (person: Person, execution: ExecutionView) =>
  as(person).upload(url(execution, '/attachments'), execution.questions[2].id, 'gauge.png', png)
const goodAnswers = ({ questions }: ExecutionView) => ({
  [questions[0].id]: 'CMP-1',
  [questions[1].id]: false,
})
async function submitted(person: Person): Promise<ExecutionView> {
  const execution = await start(person)
  await uploadPhoto(person, execution)
  const res = await as(person).post(url(execution, '/submit'), { answers: goodAnswers(execution) })
  expect(res.status).toBe(200)
  return res.body.data
}
const ids = (res: { body: { data: ExecutionSummary[] } }) => res.body.data.map((e) => e.id)
const filesOnDisk = () => readdir(env.uploadsDir).catch(() => [])

describe('start', () => {
  it('creates a draft with a copy of the questions', async () => {
    const execution = await start(world.userA)
    expect(execution).toMatchObject({
      status: 'DRAFT',
      templateName: 'Check A',
      company: { id: world.a.id },
      executedBy: { id: world.userA.id },
      submittedAt: null,
      answers: {},
      attachments: [],
      questionCount: 4,
      answeredCount: 0,
    })
    expect(execution.executionDate).toBe(execution.startedAt)
  })

  it('refuses another company’s template and a deleted one', async () => {
    const other = await as(world.userB).post('/api/executions', { templateId: templateA })
    expect(other.status).toBe(404)
    await as(world.adminA).delete(`/api/templates/${templateA}`)
    const deleted = await as(world.userA).post('/api/executions', { templateId: templateA })
    expect(deleted.status).toBe(404)
  })

  it('lets the Super Admin work in the template’s company', async () => {
    expect((await start(world.superAdmin)).company.id).toBe(world.a.id)
  })
})

describe('draft', () => {
  it('accepts missing answers and unmet limits, and replaces what was saved', async () => {
    const execution = await start(world.userA)
    const [machine, safe] = execution.questions
    const save = (answers: object) =>
      as(world.userA).put(url(execution, '/draft'), { answers })
    expect((await save({ [machine.id]: 'X', [safe.id]: true })).status).toBe(200)
    await save({ [machine.id]: 'Y', [safe.id]: null })
    const { data } = (await as(world.userA).get(url(execution))).body
    expect(data.answers).toEqual({ [machine.id]: 'Y' })
    expect(data.answeredCount).toBe(1)
    expect(data.status).toBe('DRAFT')
  })

  it('rejects the wrong kind of data, unknown questions, and files sent as answers', async () => {
    const execution = await start(world.userA)
    const [machine, , photo] = execution.questions
    const res = await as(world.userA).put(url(execution, '/draft'), {
      answers: { [machine.id]: 5, nope: 1, [photo.id]: { mimeType: 'image/png', size: 5 } },
    })
    expect(res.status).toBe(400)
    const fields = res.body.errors.map((e: { field: string }) => e.field)
    expect(fields.sort()).toEqual([machine.id, 'nope', photo.id].sort())
  })

  it('can only be changed by the person who started it', async () => {
    const execution = await start(world.userA)
    for (const person of [world.adminA, world.superAdmin]) {
      expect((await as(person).put(url(execution, '/draft'), { answers: {} })).status).toBe(403)
      expect((await as(person).post(url(execution, '/submit'), { answers: {} })).status).toBe(403)
      expect((await uploadPhoto(person, execution)).status).toBe(403)
    }
  })

  it('can be finished after its template is edited and deleted', async () => {
    const execution = await start(world.userA)
    const replacement = [{ label: 'New', type: 'BOOLEAN', required: true, config: {} }]
    await as(world.adminA).put(`/api/templates/${templateA}`, { name: 'New', items: replacement })
    await as(world.adminA).delete(`/api/templates/${templateA}`)
    await uploadPhoto(world.userA, execution)
    const answers = goodAnswers(execution)
    const res = await as(world.userA).post(url(execution, '/submit'), { answers })
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ templateName: 'Check A', questions: execution.questions })
  })
})

describe('submit', () => {
  it('checks mandatory questions and limits, and changes nothing when they fail', async () => {
    const execution = await start(world.userA)
    const [machine, safe, photo] = execution.questions
    const res = await as(world.userA).post(url(execution, '/submit'), {
      answers: { [machine.id]: 'X' },
    })
    expect(res.status).toBe(400)
    const fields = res.body.errors.map((e: { field: string }) => e.field)
    expect(fields.sort()).toEqual([machine.id, safe.id, photo.id].sort())
    const { data } = (await as(world.userA).get(url(execution))).body
    expect(data).toMatchObject({ status: 'DRAFT', answers: {} })
  })

  it('makes the record read-only for everyone', async () => {
    const execution = await submitted(world.userA)
    expect(execution.status).toBe('SUBMITTED')
    expect(execution.executionDate).toBe(execution.submittedAt)
    const own = as(world.userA)
    expect((await own.put(url(execution, '/draft'), { answers: {} })).status).toBe(409)
    expect((await own.post(url(execution, '/submit'), { answers: {} })).status).toBe(409)
    expect((await uploadPhoto(world.userA, execution)).status).toBe(409)
    const file = `/api/attachments/${execution.attachments[0].id}`
    expect((await own.delete(file)).status).toBe(409)
    expect((await as(world.superAdmin).delete(file)).status).toBe(409)
    expect((await own.get(url(execution))).body.data).toEqual(execution)
  })

  it('succeeds once when sent twice at the same time', async () => {
    const execution = await start(world.userA)
    await uploadPhoto(world.userA, execution)
    const send = () =>
      as(world.userA).post(url(execution, '/submit'), { answers: goodAnswers(execution) })
    const statuses = (await Promise.all([send(), send()])).map((res) => res.status)
    expect(statuses.sort()).toEqual([200, 409])
  })
})

describe('uploads', () => {
  it('stores a file, serves it back as a download, and replaces it', async () => {
    const execution = await start(world.userA)
    const first = await uploadPhoto(world.userA, execution)
    expect(first.status).toBe(201)
    expect(first.body.data).toEqual({
      id: expect.any(String),
      questionId: execution.questions[2].id,
      originalName: 'gauge.png',
      mimeType: 'image/png',
      size: png.length,
    })
    const file = await as(world.userA).get(`/api/attachments/${first.body.data.id}`)
    expect(file.headers['content-type']).toBe('image/png')
    expect(file.headers['content-disposition']).toContain('attachment')
    expect(Buffer.compare(file.body, png)).toBe(0)

    await uploadPhoto(world.userA, execution)
    const { data } = (await as(world.userA).get(url(execution))).body
    expect(data.attachments).toHaveLength(1)
    expect(data.attachments[0].id).not.toBe(first.body.data.id)
    expect(await filesOnDisk()).toHaveLength(1)
  })

  it('removes a file from a draft', async () => {
    const execution = await start(world.userA)
    const { id } = (await uploadPhoto(world.userA, execution)).body.data
    expect((await as(world.userA).delete(`/api/attachments/${id}`)).status).toBe(200)
    expect((await as(world.userA).get(`/api/attachments/${id}`)).status).toBe(404)
    expect(await filesOnDisk()).toEqual([])
  })

  it.each<[string, number, string, Buffer | string, number]>([
    ['a web page renamed to .png', 2, 'x.png', '<html></html>', 400],
    ['a type the question does not allow', 3, 'x.png', png, 400],
    ['a program renamed to .txt', 3, 'x.txt', Buffer.from([0x4d, 0x5a, 0, 1, 2]), 400],
    ['an empty file', 3, 'x.txt', '', 400],
    ['a file over the question’s limit', 3, 'x.txt', 'a'.repeat(1024 * 1024 + 1), 400],
    ['a file over the server’s limit', 3, 'x.txt', Buffer.alloc(25 * 1024 * 1024 + 1, 97), 413],
    ['a file for a text question', 0, 'x.txt', 'hello', 400],
    ['a real PDF', 3, 'x.pdf', '%PDF-1.4\n%%EOF', 201],
    ['a CSV', 3, 'x.csv', 'a,b\n1,2', 201],
    ['text that starts like a bitmap', 3, 'x.txt', 'BM is a shop name', 201],
  ])('handles %s', async (_, question, name, content, status) => {
    const execution = await start(world.userA)
    const res = await as(world.userA).upload(
      url(execution, '/attachments'),
      execution.questions[question].id,
      name,
      content,
    )
    expect(res.status).toBe(status)
    expect(await filesOnDisk()).toHaveLength(status === 201 ? 1 : 0)
  })

  it('keeps names with accents, but not paths', async () => {
    const execution = await start(world.userA)
    const res = await as(world.userA).upload(
      url(execution, '/attachments'),
      execution.questions[3].id,
      '../../रिपोर्ट é.txt',
      'hello',
    )
    expect(res.body.data.originalName).toBe('रिपोर्ट é.txt')
    const file = await as(world.userA).get(`/api/attachments/${res.body.data.id}`)
    expect(file.status).toBe(200)
  })

  it('returns 404 when the file is gone from the disk', async () => {
    const execution = await submitted(world.userA)
    await rm(env.uploadsDir, { recursive: true })
    const res = await as(world.userA).get(`/api/attachments/${execution.attachments[0].id}`)
    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
  })
})

describe('access', () => {
  it('keeps executions, files and PDFs to those who may see them', async () => {
    const execution = await submitted(world.adminA)
    const paths = [
      url(execution),
      url(execution, '/pdf'),
      `/api/attachments/${execution.attachments[0].id}`,
    ]
    for (const path of paths) {
      // userA is in the same company, but Users only see their own.
      for (const person of [world.userA, world.adminB, world.userB]) {
        expect((await as(person).get(path)).status).toBe(404)
      }
      for (const person of [world.adminA, world.superAdmin]) {
        expect((await as(person).get(path)).status).toBe(200)
      }
    }
  })

  it('returns 404, not 403, when changing another company’s draft', async () => {
    const execution = await start(world.userA)
    const body = { answers: {} }
    expect((await as(world.adminB).put(url(execution, '/draft'), body)).status).toBe(404)
    expect((await as(world.adminB).post(url(execution, '/submit'), body)).status).toBe(404)
    expect((await uploadPhoto(world.adminB, execution)).status).toBe(404)
  })

  it('lists only what each person may see, whatever they ask for', async () => {
    const byUser = await start(world.userA)
    const byAdmin = await start(world.adminA)
    const list = (person: Person, query = '') => as(person).get(`/api/executions${query}`)
    expect(ids(await list(world.userA))).toEqual([byUser.id])
    expect(ids(await list(world.userA, `?executedById=${world.adminA.id}`))).toEqual([])
    expect(ids(await list(world.adminA))).toEqual([byAdmin.id, byUser.id])
    expect(ids(await list(world.adminB, `?companyId=${world.a.id}`))).toEqual([])
    expect(ids(await list(world.superAdmin))).toHaveLength(2)
    expect(ids(await list(world.superAdmin, `?companyId=${world.b.id}`))).toEqual([])
  })
})

describe('reports', () => {
  it('filters by date, checklist, status and person, and sorts', async () => {
    const draft = await start(world.userA)
    const done = await submitted(world.adminA)
    const old = new Date('2026-03-10T18:30:00Z')
    await prisma.execution.update({
      where: { id: draft.id },
      data: { startedAt: old, executionDate: old },
    })
    const list = async (query: string) =>
      ids(await as(world.adminA).get(`/api/executions?${query}`))
    expect(await list('status=DRAFT')).toEqual([draft.id])
    expect(await list(`executedById=${world.adminA.id}`)).toEqual([done.id])
    expect(await list(`templateId=${templateA}`)).toHaveLength(2)
    expect(await list(`templateId=${world.a.id}`)).toEqual([])
    expect(await list('search=usera')).toEqual([draft.id])
    expect(await list('sortBy=executedBy&sortOrder=desc')).toEqual([draft.id, done.id])
    // `from` is included and `to` is not.
    const from = '2026-03-10T18:30:00Z'
    expect(await list(`from=${from}&to=2026-03-11T18:30:00Z`)).toEqual([draft.id])
    expect(await list(`to=${from}`)).toEqual([])
    expect((await as(world.adminA).get('/api/executions?from=yesterday')).status).toBe(400)
  })

  it('offers only filters that have visible executions, including deleted templates', async () => {
    await start(world.userA)
    await as(world.adminA).delete(`/api/templates/${templateA}`)
    const options = async (person: Person) =>
      (await as(person).get('/api/executions/filters')).body.data
    expect(await options(world.adminA)).toEqual({
      templates: [{ id: templateA, name: 'Check A', companyName: 'Company A' }],
      executors: [{ id: world.userA.id, name: 'UserA' }],
    })
    expect(await options(world.adminB)).toEqual({ templates: [], executors: [] })
  })
})

describe('PDF', () => {
  it('contains the report', async () => {
    const execution = await submitted(world.userA)
    const pictures = new Map([[execution.attachments[0].id, 'PICTURE']])
    const text = JSON.stringify(describeReport(execution, pictures, 'Asia/Kolkata'))
    for (const part of ['Check A', 'Company A', 'UserA', 'Submitted', 'CMP-1', 'PICTURE']) {
      expect(text).toContain(part)
    }
    expect(text).toContain('Not answered')
  })

  it('downloads, with the picture embedded', async () => {
    const execution = await submitted(world.userA)
    const res = await as(world.userA).get(url(execution, '/pdf?timeZone=Asia/Kolkata'))
    expect(res.headers['content-type']).toBe('application/pdf')
    expect(res.headers['content-disposition']).toContain('Check A.pdf')
    expect(res.body.subarray(0, 5).toString()).toBe('%PDF-')
    expect(res.body.includes('/Subtype /Image')).toBe(true)
    expect((await as(world.userA).get(url(execution, '/pdf?timeZone=Mars'))).status).toBe(400)
  })

  it('still works when a picture is missing or damaged', async () => {
    const execution = await submitted(world.userA)
    const [name] = await filesOnDisk()
    const file = path.join(env.uploadsDir, name)
    const content = await readFile(file)
    await writeFile(file, content.subarray(0, content.length / 2))
    expect((await createReportPdf(execution, 'UTC')).subarray(0, 5).toString()).toBe('%PDF-')
    await rm(file)
    expect((await createReportPdf(execution, 'UTC')).subarray(0, 5).toString()).toBe('%PDF-')
  })
})
