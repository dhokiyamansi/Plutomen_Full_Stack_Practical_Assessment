import { beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/lib/prisma.js'
import { as, createWorld, PASSWORD, type World } from './support/helpers.js'

let world: World
beforeEach(async () => {
  world = await createWorld()
})

const newUser = (extra: object = {}) => ({
  name: 'New Person',
  email: 'new@test.example.com',
  password: PASSWORD,
  role: 'USER',
  ...extra,
})
const names = (res: { body: { data: { name: string }[] } }) => res.body.data.map((u) => u.name)

describe('list', () => {
  it('is not for Users', async () => {
    expect((await as(world.userA).get('/api/users')).status).toBe(403)
  })

  it('shows an Admin only their own company, even when they ask for another', async () => {
    for (const url of ['/api/users', `/api/users?companyId=${world.b.id}`]) {
      expect(names(await as(world.adminA).get(url))).toEqual(['AdminA', 'UserA'])
    }
  })

  it('shows the Super Admin every company, or the one they choose', async () => {
    const all = await as(world.superAdmin).get('/api/users')
    expect(names(all)).toEqual(['AdminA', 'AdminB', 'UserA', 'UserB'])
    const one = await as(world.superAdmin).get(`/api/users?companyId=${world.b.id}`)
    expect(names(one)).toEqual(['AdminB', 'UserB'])
  })

  it('never returns password hashes', async () => {
    const res = await as(world.superAdmin).get('/api/users')
    expect(JSON.stringify(res.body)).not.toContain('passwordHash')
  })

  it('pages, sorts and searches', async () => {
    const page = await as(world.superAdmin).get(
      '/api/users?page=2&pageSize=3&sortBy=name&sortOrder=desc',
    )
    expect(names(page)).toEqual(['AdminA'])
    expect(page.body.meta).toEqual({ page: 2, pageSize: 3, total: 4 })
    expect(names(await as(world.adminA).get('/api/users?search=USERA'))).toEqual(['UserA'])
  })

  it('refuses to sort on other columns', async () => {
    const res = await as(world.adminA).get('/api/users?sortBy=passwordHash')
    expect(res.status).toBe(400)
  })
})

describe('add', () => {
  it('puts an Admin’s new user in their own company, whatever companyId they send', async () => {
    const res = await as(world.adminA).post('/api/users', newUser({ companyId: world.b.id }))
    expect(res.status).toBe(201)
    expect(res.body.data.company.id).toBe(world.a.id)
  })

  it('needs a company from the Super Admin', async () => {
    const missing = await as(world.superAdmin).post('/api/users', newUser())
    expect(missing.status).toBe(400)
    expect(missing.body.errors[0].field).toBe('companyId')
    const chosen = await as(world.superAdmin).post('/api/users', newUser({ companyId: world.b.id }))
    expect(chosen.body.data.company.id).toBe(world.b.id)
  })

  it('cannot create a Super Admin', async () => {
    const res = await as(world.superAdmin).post(
      '/api/users',
      newUser({ companyId: world.a.id, role: 'SUPER_ADMIN' }),
    )
    expect(res.status).toBe(400)
  })

  it('rejects an email in use, even by another company', async () => {
    const res = await as(world.adminA).post('/api/users', newUser({ email: 'USERB@test.example.com' }))
    expect(res.status).toBe(409)
    expect(res.body.errors[0].field).toBe('email')
  })

  it('is not for Users', async () => {
    expect((await as(world.userA).post('/api/users', newUser())).status).toBe(403)
  })
})

describe('edit', () => {
  it('changes details, and reactivates', async () => {
    const url = `/api/users/${world.userA.id}`
    const res = await as(world.adminA).patch(url, { name: 'Renamed', role: 'ADMIN', isActive: false })
    expect(res.body.data).toMatchObject({ name: 'Renamed', role: 'ADMIN', isActive: false })
    expect((await as(world.adminA).patch(url, { isActive: true })).body.data.isActive).toBe(true)
  })

  it('returns 404 for another company’s user and changes nothing', async () => {
    const res = await as(world.adminA).patch(`/api/users/${world.userB.id}`, { name: 'Hacked' })
    expect(res.status).toBe(404)
    const user = await prisma.user.findUniqueOrThrow({ where: { id: world.userB.id } })
    expect(user.name).toBe('UserB')
  })

  it('returns 404 for the Super Admin and for a malformed id', async () => {
    for (const id of [world.superAdmin.id, 'not-an-id']) {
      const res = await as(world.superAdmin).patch(`/api/users/${id}`, { isActive: false })
      expect(res.status).toBe(404)
    }
  })

  it('ignores attempts to move a user to another company', async () => {
    const res = await as(world.adminA).patch(`/api/users/${world.userA.id}`, {
      companyId: world.b.id,
    })
    expect(res.body.data.company.id).toBe(world.a.id)
  })

  it('stops people deactivating themselves or changing their own role', async () => {
    const url = `/api/users/${world.adminA.id}`
    expect((await as(world.adminA).patch(url, { isActive: false })).status).toBe(403)
    expect((await as(world.adminA).patch(url, { role: 'USER' })).status).toBe(403)
    expect((await as(world.adminA).patch(url, { name: 'My New Name' })).status).toBe(200)
  })

  it('allows keeping your own email but not taking another', async () => {
    const url = `/api/users/${world.userA.id}`
    expect((await as(world.adminA).patch(url, { email: world.userA.email })).status).toBe(200)
    expect((await as(world.adminA).patch(url, { email: world.userB.email })).status).toBe(409)
  })
})
