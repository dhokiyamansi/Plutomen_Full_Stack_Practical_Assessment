import type { QuestionInput, TemplateSummary, TemplateView } from '@checklist/shared'
import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/lib/prisma.js'
import { as, createWorld, type World } from './support/helpers.js'

let world: World
beforeEach(async () => {
  world = await createWorld()
})

const everyType: QuestionInput[] = [
  { label: 'Machine ID', type: 'TEXT', required: true, config: { minLength: 2, maxLength: 20 } },
  { label: 'Temperature', type: 'NUMBER', required: true, config: { min: 0, max: 120 } },
  { label: 'Guard in place?', type: 'BOOLEAN', required: true, config: {} },
  { label: 'Condition', type: 'SINGLE_SELECT', required: true, config: { options: ['Good', 'Bad'] } },
  { label: 'Parts', type: 'MULTI_SELECT', required: false, config: { options: ['Belt', 'Valve'] } },
  { label: 'Next service', type: 'DATE', required: false, config: { min: '2026-01-01' } },
  { label: 'Photo', type: 'IMAGE', required: false, config: { allowedTypes: ['PNG'], maxSizeMb: 5 } },
  { label: 'Record', type: 'FILE', required: false, config: { allowedTypes: ['PDF'], maxSizeMb: 10 } },
]
const body = (extra: object = {}) => ({
  name: 'Inspection',
  description: 'Weekly',
  items: everyType,
  ...extra,
})
async function create(user: { token: string }, extra?: object): Promise<TemplateView> {
  const res = await as(user).post('/api/templates', body(extra))
  expect(res.status).toBe(201)
  return res.body.data
}
const names = (res: { body: { data: TemplateSummary[] } }) => res.body.data.map((t) => t.name)
const labels = (template: TemplateView) => template.items.map((item) => item.label)

describe('create', () => {
  it('saves every question type with its rules, in order', async () => {
    const created = await create(world.adminA)
    const { body: read } = await as(world.adminA).get(`/api/templates/${created.id}`)
    expect(read.data).toEqual(created)
    expect(read.data).toMatchObject({
      name: 'Inspection',
      company: { id: world.a.id },
      createdByName: 'AdminA',
      questionCount: 8,
      items: everyType.map((item, order) => ({ ...item, order })),
    })
  })

  it('uses an Admin’s own company, whatever companyId they send', async () => {
    expect((await create(world.adminA, { companyId: world.b.id })).company.id).toBe(world.a.id)
  })

  it('needs a real company from the Super Admin', async () => {
    for (const companyId of [undefined, '7f1f6a0e-3a53-4c55-9a40-0d3f2f2f0a01']) {
      const res = await as(world.superAdmin).post('/api/templates', body({ companyId }))
      expect(res.status).toBe(400)
      expect(res.body.errors[0].field).toBe('companyId')
    }
    expect((await create(world.superAdmin, { companyId: world.b.id })).company.id).toBe(world.b.id)
  })

  it.each<[string, object, string]>([
    ['no name', { name: ' ' }, 'name'],
    ['no questions', { items: [] }, 'items'],
    ['a question without a label', { items: [{ ...everyType[0], label: '' }] }, 'items.0.label'],
    [
      'an unknown type',
      { items: [everyType[0], { ...everyType[0], type: 'RATING' }] },
      'items.1.type',
    ],
    [
      'too few options',
      { items: [{ ...everyType[3], config: { options: ['Only'] } }] },
      'items.0.config.options',
    ],
    [
      'limits the wrong way round',
      { items: [{ ...everyType[1], config: { min: 5, max: 1 } }] },
      'items.0.config',
    ],
    [
      'rules of another type',
      { items: [{ ...everyType[2], config: { min: 5 } }] },
      'items.0.config',
    ],
  ])('rejects %s and names the field', async (_, extra, field) => {
    const res = await as(world.adminA).post('/api/templates', body(extra))
    expect(res.status).toBe(400)
    expect(res.body.errors[0].field).toBe(field)
    expect(await prisma.template.count()).toBe(0)
  })
})

describe('list', () => {
  it('shows the newest first, and searches, sorts and pages', async () => {
    for (const name of ['Banana', 'Apple', 'Cherry']) await create(world.adminA, { name })
    const list = (query = '') => as(world.adminA).get(`/api/templates${query}`)
    expect(names(await list())).toEqual(['Cherry', 'Apple', 'Banana'])
    expect(names(await list('?sortBy=name&sortOrder=asc'))).toEqual(['Apple', 'Banana', 'Cherry'])
    expect(names(await list('?search=APP'))).toEqual(['Apple'])
    const page = await list('?page=2&pageSize=2')
    expect(names(page)).toEqual(['Banana'])
    expect(page.body.meta).toEqual({ page: 2, pageSize: 2, total: 3 })
  })

  it('keeps companies apart', async () => {
    await create(world.adminA, { name: 'In A' })
    await create(world.adminB, { name: 'In B' })
    const asked = `/api/templates?companyId=${world.b.id}`
    expect(names(await as(world.adminA).get(asked))).toEqual(['In A'])
    expect(names(await as(world.userA).get(asked))).toEqual(['In A'])
    expect(names(await as(world.superAdmin).get(asked))).toEqual(['In B'])
    expect(names(await as(world.superAdmin).get('/api/templates'))).toEqual(['In B', 'In A'])
  })
})

describe('update', () => {
  it('edits, adds, removes and reorders, keeping the ids of kept questions', async () => {
    const { id, items } = await create(world.adminA)
    const [machine, temperature] = items
    const added = { label: 'Notes', type: 'TEXT', required: false, config: {} }
    const res = await as(world.adminA).put(
      `/api/templates/${id}`,
      body({ name: 'Renamed', items: [{ ...temperature, label: 'Oil temperature' }, added, machine] }),
    )
    expect(res.status).toBe(200)
    expect(res.body.data.name).toBe('Renamed')
    expect(labels(res.body.data)).toEqual(['Oil temperature', 'Notes', 'Machine ID'])
    expect(res.body.data.items.map((i: { order: number }) => i.order)).toEqual([0, 1, 2])
    expect(res.body.data.items[0].id).toBe(temperature.id)
    expect(res.body.data.items[2].id).toBe(machine.id)
  })

  it('changes nothing when one question is invalid', async () => {
    const template = await create(world.adminA)
    const items = [{ ...template.items[3], config: { options: [] } }]
    const url = `/api/templates/${template.id}`
    expect((await as(world.adminA).put(url, body({ name: 'X', items }))).status).toBe(400)
    expect((await as(world.adminA).get(url)).body.data).toEqual(template)
  })

  it('rejects a question from another template, and undoes the rest', async () => {
    const template = await create(world.adminA)
    const other = await create(world.adminB)
    const url = `/api/templates/${template.id}`
    const res = await as(world.adminA).put(url, body({ name: 'X', items: [other.items[0]] }))
    expect(res.status).toBe(400)
    expect(res.body.errors[0].field).toBe('items.0.id')
    expect((await as(world.adminA).get(url)).body.data).toEqual(template)
    const otherNow = await as(world.adminB).get(`/api/templates/${other.id}`)
    expect(otherNow.body.data).toEqual(other)
  })

  it('rejects the same question twice', async () => {
    const { id, items } = await create(world.adminA)
    const res = await as(world.adminA).put(
      `/api/templates/${id}`,
      body({ items: [items[0], items[0]] }),
    )
    expect(res.status).toBe(400)
  })

  it('leaves one complete version when two people save at once', async () => {
    const { id } = await create(world.adminA)
    const save = (label: string) =>
      as(world.adminA).put(
        `/api/templates/${id}`,
        body({
          name: label,
          items: [1, 2, 3].map(() => ({ label, type: 'BOOLEAN', required: true, config: {} })),
        }),
      )
    const results = await Promise.all([save('One'), save('Two'), save('Three')])
    expect(results.map((res) => res.status)).toEqual([200, 200, 200])
    const { data } = (await as(world.adminA).get(`/api/templates/${id}`)).body
    expect(labels(data)).toEqual([data.name, data.name, data.name])
  })

  it('does not change executions that already started', async () => {
    const { id, items } = await create(world.adminA)
    const execution = await prisma.execution.create({
      data: {
        companyId: world.a.id,
        templateId: id,
        executedById: world.userA.id,
        templateName: 'Inspection',
        questions: items,
      },
    })
    const replacement = { label: 'New', type: 'BOOLEAN', required: true, config: {} }
    await as(world.adminA).put(`/api/templates/${id}`, body({ name: 'X', items: [replacement] }))
    await as(world.adminA).delete(`/api/templates/${id}`)
    expect(await prisma.execution.findUnique({ where: { id: execution.id } })).toEqual(execution)
  })
})

describe('delete', () => {
  it('hides the template everywhere but keeps its record', async () => {
    const { id } = await create(world.adminA)
    const url = `/api/templates/${id}`
    expect((await as(world.adminA).delete(url)).status).toBe(200)
    expect(names(await as(world.adminA).get('/api/templates'))).toEqual([])
    expect((await as(world.adminA).get(url)).status).toBe(404)
    expect((await as(world.adminA).put(url, body())).status).toBe(404)
    expect((await as(world.adminA).delete(url)).status).toBe(404)
    expect(await prisma.template.findUnique({ where: { id } })).not.toBeNull()
  })
})

describe('access', () => {
  it('lets Users read but not change', async () => {
    const { id } = await create(world.adminA)
    const url = `/api/templates/${id}`
    expect((await as(world.userA).get(url)).status).toBe(200)
    expect((await as(world.userA).post('/api/templates', body())).status).toBe(403)
    expect((await as(world.userA).put(url, body())).status).toBe(403)
    expect((await as(world.userA).delete(url)).status).toBe(403)
  })

  it('returns 404 for another company’s template and changes nothing', async () => {
    const template = await create(world.adminA)
    const url = `/api/templates/${template.id}`
    expect((await as(world.adminB).get(url)).status).toBe(404)
    expect((await as(world.userB).get(url)).status).toBe(404)
    expect((await as(world.adminB).put(url, body({ name: 'Hacked' }))).status).toBe(404)
    expect((await as(world.adminB).delete(url)).status).toBe(404)
    expect((await as(world.adminA).get(url)).body.data).toEqual(template)
  })

  it('lets the Super Admin edit and delete in any company', async () => {
    const { id } = await create(world.adminA)
    const url = `/api/templates/${id}`
    const saved = await as(world.superAdmin).put(url, body({ name: 'Edited' }))
    expect(saved.body.data).toMatchObject({ name: 'Edited', company: { id: world.a.id } })
    expect((await as(world.superAdmin).delete(url)).status).toBe(200)
  })
})
