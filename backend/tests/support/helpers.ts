import type { Role } from '@checklist/shared'
import request from 'supertest'
import { createApp } from '../../src/app.js'
import { env } from '../../src/config/env.js'
import { hashPassword } from '../../src/lib/passwords.js'
import { prisma } from '../../src/lib/prisma.js'
import { createToken } from '../../src/modules/auth/tokens.js'

export const app = createApp()
export const PASSWORD = 'test-password'
const passwordHash = hashPassword(PASSWORD)

export async function emptyDatabase() {
  if (new URL(env.databaseUrl).pathname !== '/checklist_test') {
    throw new Error('Refusing to empty a database that is not the test database')
  }
  await prisma.$executeRaw`TRUNCATE "Company", "User" CASCADE`
}

export async function addUser(role: Role, name: string, companyId?: string) {
  const user = await prisma.user.create({
    data: {
      name,
      role,
      companyId,
      email: `${name.toLowerCase()}@test.example.com`,
      passwordHash: await passwordHash,
    },
  })
  return { ...user, token: createToken(user.id) }
}

/** Two companies with an Admin and a User each, and the Super Admin. */
export async function createWorld() {
  await emptyDatabase()
  const a = await prisma.company.create({ data: { name: 'Company A' } })
  const b = await prisma.company.create({ data: { name: 'Company B' } })
  return {
    a,
    b,
    superAdmin: await addUser('SUPER_ADMIN', 'Super'),
    adminA: await addUser('ADMIN', 'AdminA', a.id),
    userA: await addUser('USER', 'UserA', a.id),
    adminB: await addUser('ADMIN', 'AdminB', b.id),
    userB: await addUser('USER', 'UserB', b.id),
  }
}
export type World = Awaited<ReturnType<typeof createWorld>>

/** Sends requests as the given user. */
export function as({ token }: { token: string }) {
  const auth = { Authorization: `Bearer ${token}` }
  return {
    get: (url: string) => request(app).get(url).set(auth),
    post: (url: string, body: object) => request(app).post(url).set(auth).send(body),
    upload: (url: string, questionId: string, name: string, content: Buffer | string) =>
      request(app)
        .post(url)
        .set(auth)
        .field('questionId', questionId)
        .attach('file', Buffer.from(content), name),
    put: (url: string, body: object) => request(app).put(url).set(auth).send(body),
    delete: (url: string) => request(app).delete(url).set(auth),
    patch: (url: string, body: object) => request(app).patch(url).set(auth).send(body),
  }
}
