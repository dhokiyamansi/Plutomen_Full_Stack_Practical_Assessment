import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/lib/prisma.js'
import { as, createWorld, PASSWORD, type World } from './support/helpers.js'

let world: World
beforeEach(async () => {
  world = await createWorld()
})

const newCompany = (name: string, email: string) => ({
  name,
  admin: { name: 'First Admin', email, password: PASSWORD },
})

it('is only for the Super Admin', async () => {
  for (const user of [world.adminA, world.userA]) {
    expect((await as(user).get('/api/companies')).status).toBe(403)
    const res = await as(user).post('/api/companies', newCompany('C', 'c@test.example.com'))
    expect(res.status).toBe(403)
  }
})

it('lists companies with their counts', async () => {
  const res = await as(world.superAdmin).get('/api/companies?search=company a')
  expect(res.body.meta).toEqual({ page: 1, pageSize: 10, total: 1 })
  expect(res.body.data[0]).toMatchObject({
    name: 'Company A',
    adminName: 'AdminA',
    userCount: 2,
    templateCount: 0,
    submittedCount: 0,
  })
})

describe('register', () => {
  it('creates the company and an Admin who can sign in', async () => {
    const body = newCompany('Company C', 'Admin@C.example.com')
    const res = await as(world.superAdmin).post('/api/companies', body)
    expect(res.status).toBe(201)
    expect(res.body.data).toMatchObject({ name: 'Company C', adminName: 'First Admin' })

    const admin = await prisma.user.findUnique({ where: { email: 'admin@c.example.com' } })
    expect(admin).toMatchObject({ role: 'ADMIN', companyId: res.body.data.id })
    expect(admin?.passwordHash).not.toContain(PASSWORD)
  })

  it('rejects a taken name, ignoring case', async () => {
    const body = newCompany('company a', 'new@test.example.com')
    const res = await as(world.superAdmin).post('/api/companies', body)
    expect(res.status).toBe(409)
    expect(res.body.errors[0].field).toBe('name')
  })

  it('creates nothing when the email is taken', async () => {
    const body = newCompany('Company C', world.adminA.email)
    const res = await as(world.superAdmin).post('/api/companies', body)
    expect(res.status).toBe(409)
    expect(res.body.errors[0].field).toBe('admin.email')
    expect(await prisma.company.count()).toBe(2)
  })
})
