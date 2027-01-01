import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, stat } from 'node:fs/promises'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import { env } from '../../src/config/env.js'
import type { Prisma } from '../../src/generated/prisma/client.js'
import { prisma } from '../../src/lib/prisma.js'
import {
  companies,
  DEMO_PASSWORD,
  SeedFile,
  superAdmin,
  type SeedCompany,
  type SeedExecution,
} from './data.js'

type Tx = Prisma.TransactionClient

const filesDir = path.join(import.meta.dirname, 'files')

async function seedCompany(tx: Tx, data: SeedCompany, passwordHash: string) {
  const company = await tx.company.create({
    data: { name: data.name, createdAt: new Date(data.createdAt) },
  })

  const userIds = new Map<string, string>()
  for (const user of data.users) {
    const { id } = await tx.user.create({
      data: { ...user, passwordHash, companyId: company.id },
    })
    userIds.set(user.email, id)
  }
  const userId = (email: string) => {
    const id = userIds.get(email)
    if (!id) throw new Error(`${email} is not a user of ${data.name}`)
    return id
  }

  for (const template of data.templates) {
    // The same objects become the template's items and each execution's frozen copy.
    const questions = template.questions.map((q, order) => ({ id: randomUUID(), ...q, order }))
    const { id: templateId } = await tx.template.create({
      data: {
        companyId: company.id,
        createdById: userId(data.users[0].email),
        name: template.name,
        description: template.description,
        createdAt: new Date(template.createdAt),
        items: { createMany: { data: questions } },
      },
    })

    for (const execution of template.executions) {
      const { answers, attachments } = await buildResponses(
        execution,
        questions.map((q) => q.id),
      )
      const at = new Date(execution.at)
      await tx.execution.create({
        data: {
          companyId: company.id,
          templateId,
          executedById: userId(execution.by),
          status: execution.status,
          templateName: template.name,
          questions,
          startedAt: at,
          submittedAt: execution.status === 'SUBMITTED' ? at : null,
          executionDate: at,
          answers: { createMany: { data: answers } },
          attachments: { createMany: { data: attachments } },
        },
      })
    }
  }
}

/** Splits responses into answers and attachments, copying files into the uploads folder. */
async function buildResponses(execution: SeedExecution, questionIds: string[]) {
  const answers: Prisma.AnswerCreateManyExecutionInput[] = []
  const attachments: Prisma.AttachmentCreateManyExecutionInput[] = []

  for (const [index, value] of execution.answers.entries()) {
    const questionId = questionIds[index]
    if (!(value instanceof SeedFile)) {
      answers.push({ questionId, value })
      continue
    }
    const source = path.join(filesDir, value.name)
    const storedName = `${randomUUID()}${path.extname(value.name)}`
    await copyFile(source, path.join(env.uploadsDir, storedName))
    attachments.push({
      questionId,
      originalName: value.name,
      storedName,
      mimeType: value.mimeType,
      size: (await stat(source)).size,
    })
  }
  return { answers, attachments }
}

async function main() {
  // Never mix demo data into a database that is already in use.
  if ((await prisma.user.count()) > 0 || (await prisma.company.count()) > 0) {
    console.log('The database already has data, so nothing was seeded.')
    return
  }

  await mkdir(env.uploadsDir, { recursive: true })
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)

  // All or nothing: a failed seed leaves the database empty.
  await prisma.$transaction(
    async (tx) => {
      await tx.user.create({ data: { ...superAdmin, passwordHash } })
      for (const company of companies) await seedCompany(tx, company, passwordHash)
    },
    { timeout: 30_000 },
  )
  console.log(`Seeded ${companies.length} companies. Every demo password is ${DEMO_PASSWORD}`)
}

try {
  await main()
} finally {
  await prisma.$disconnect()
}
