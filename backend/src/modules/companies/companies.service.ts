import { listQuerySchema, type CompanyView, type RegisterCompanyInput } from '@checklist/shared'
import type { z } from 'zod'
import type { Prisma } from '../../generated/prisma/client.js'
import { HttpError } from '../../lib/http.js'
import { hashPassword } from '../../lib/passwords.js'
import { prisma } from '../../lib/prisma.js'
import { assertEmailIsFree } from '../users/users.service.js'

export const companyListQuery = listQuerySchema(['name', 'createdAt'], {
  sortBy: 'name',
  sortOrder: 'asc',
})

const companySelect = {
  id: true,
  name: true,
  createdAt: true,
  users: {
    where: { role: 'ADMIN' },
    orderBy: { createdAt: 'asc' },
    take: 1,
    select: { name: true },
  },
  _count: {
    select: {
      users: true,
      templates: { where: { deletedAt: null } },
      executions: { where: { status: 'SUBMITTED' } },
    },
  },
} satisfies Prisma.CompanySelect

type CompanyRow = Prisma.CompanyGetPayload<{ select: typeof companySelect }>

const toView = ({ id, name, createdAt, users, _count }: CompanyRow): CompanyView => ({
  id,
  name,
  createdAt: createdAt.toISOString(),
  adminName: users[0]?.name ?? null,
  userCount: _count.users,
  templateCount: _count.templates,
  submittedCount: _count.executions,
})

export async function listCompanies({
  page,
  pageSize,
  search,
  sortBy,
  sortOrder,
}: z.infer<typeof companyListQuery>) {
  const where: Prisma.CompanyWhereInput = search
    ? { name: { contains: search, mode: 'insensitive' } }
    : {}
  const [rows, total] = await prisma.$transaction([
    prisma.company.findMany({
      where,
      select: companySelect,
      orderBy: [{ [sortBy]: sortOrder }, { id: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.company.count({ where }),
  ])
  return { companies: rows.map(toView), meta: { page, pageSize, total } }
}

export async function registerCompany({ name, admin }: RegisterCompanyInput): Promise<CompanyView> {
  const existing = await prisma.company.findFirst({
    where: { name: { equals: name, mode: 'insensitive' } },
    select: { id: true },
  })
  if (existing) {
    const message = 'This company is already registered.'
    throw new HttpError(409, message, [{ field: 'name', message }])
  }
  await assertEmailIsFree(admin.email, 'admin.email')

  // A nested create is one transaction: the company never exists without its Admin.
  const company = await prisma.company.create({
    data: {
      name,
      users: {
        create: {
          name: admin.name,
          email: admin.email,
          role: 'ADMIN',
          passwordHash: await hashPassword(admin.password),
        },
      },
    },
    select: companySelect,
  })
  return toView(company)
}
