import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { env } from '../src/config/env.js'
import { prisma } from '../src/lib/prisma.js'
import { app, as, createWorld, PASSWORD, type World } from './support/helpers.js'

let world: World
beforeEach(async () => {
  world = await createWorld()
})

const login = (email: string, password: string) =>
  request(app).post('/api/auth/login').send({ email, password })

describe('login', () => {
  it('returns a working token, whatever the case of the email', async () => {
    const res = await login(' ADMINA@test.example.com ', PASSWORD)
    expect(res.status).toBe(200)
    expect(res.body.data.user).toEqual({
      id: world.adminA.id,
      name: 'AdminA',
      email: 'admina@test.example.com',
      role: 'ADMIN',
      isActive: true,
      company: { id: world.a.id, name: 'Company A' },
    })
    const me = await as(res.body.data).get('/api/auth/me')
    expect(me.body.data.id).toBe(world.adminA.id)
  })

  it('answers a wrong password and an unknown email the same way', async () => {
    const wrongPassword = await login(world.adminA.email, 'wrong-password')
    const unknownEmail = await login('nobody@test.example.com', PASSWORD)
    expect(wrongPassword.status).toBe(401)
    expect(unknownEmail.status).toBe(401)
    expect(unknownEmail.body).toEqual(wrongPassword.body)
  })

  it('names the fields that are missing', async () => {
    const res = await login('', '')
    expect(res.status).toBe(400)
    expect(res.body.errors.map((e: { field: string }) => e.field)).toEqual(['email', 'password'])
  })

  it('rejects an inactive user', async () => {
    await prisma.user.update({ where: { id: world.userA.id }, data: { isActive: false } })
    expect((await login(world.userA.email, PASSWORD)).status).toBe(403)
  })
})

describe('token', () => {
  it('stops working as soon as the user is deactivated', async () => {
    expect((await as(world.userA).get('/api/auth/me')).status).toBe(200)
    await as(world.adminA).patch(`/api/users/${world.userA.id}`, { isActive: false })
    expect((await as(world.userA).get('/api/auth/me')).status).toBe(401)
  })

  it.each([
    ['garbage', () => 'garbage'],
    ['expired', (id: string) => jwt.sign({}, env.jwtSecret, { subject: id, expiresIn: -1 })],
    ['signed with another secret', (id: string) => jwt.sign({}, 'x'.repeat(32), { subject: id })],
    ['unsigned', (id: string) => jwt.sign({}, '', { algorithm: 'none', subject: id })],
  ])('is rejected when %s', async (_, makeToken) => {
    const token = makeToken(world.superAdmin.id)
    expect((await as({ token }).get('/api/auth/me')).status).toBe(401)
  })

  it('is required', async () => {
    for (const url of ['/api/auth/me', '/api/users', '/api/companies']) {
      expect((await request(app).get(url)).status).toBe(401)
    }
  })
})
