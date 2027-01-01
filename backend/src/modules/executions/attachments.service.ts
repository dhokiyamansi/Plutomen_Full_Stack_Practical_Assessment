import path from 'node:path'
import {
  FILE_TYPES,
  isUploadQuestion,
  validateAnswer,
  type AttachmentView,
  type UserView,
} from '@checklist/shared'
import { detectFileType } from '../../lib/file-types.js'
import { fieldError, HttpError } from '../../lib/http.js'
import { prisma } from '../../lib/prisma.js'
import { deleteUpload, saveUpload } from '../../lib/storage.js'
import { lockOwnDraft, visibleTo } from './access.js'
import { attachmentSelect, readQuestions } from './executions.view.js'

export const ATTACHMENT_NOT_FOUND = 'File not found.'

/** Answers an Image or File question. A new file replaces the old one. */
export async function addAttachment(
  user: UserView,
  executionId: string,
  questionId: string,
  file: { originalname: string; buffer: Buffer; size: number },
): Promise<AttachmentView> {
  const execution = await prisma.execution.findUniqueOrThrow({
    where: { id: executionId },
    select: { questions: true },
  })
  const question = readQuestions(execution.questions).find(({ id }) => id === questionId)
  if (!question || !isUploadQuestion(question)) {
    throw new HttpError(400, 'This question does not take a file.')
  }

  const type = await detectFileType(file.buffer, file.originalname)
  const mimeType = type ? FILE_TYPES[type].mimeType : 'unknown'
  const error = validateAnswer(question, { mimeType, size: file.size }, 'submit')
  if (error || !type) throw fieldError(400, questionId, error ?? 'This file type is not allowed.')

  const storedName = await saveUpload(file.buffer, FILE_TYPES[type].extensions[0])
  try {
    const { created, replaced } = await prisma.$transaction(async (tx) => {
      await lockOwnDraft(tx, user, executionId)
      const key = { executionId_questionId: { executionId, questionId } }
      const replaced = await tx.attachment.findUnique({ where: key, select: { storedName: true } })
      if (replaced) await tx.attachment.delete({ where: key })
      const created = await tx.attachment.create({
        data: {
          executionId,
          questionId,
          // Only ever shown, but some browsers send a whole path.
          originalName: path.basename(file.originalname).slice(-200),
          storedName,
          mimeType,
          size: file.size,
        },
        select: attachmentSelect,
      })
      return { created, replaced }
    })
    // Only once nothing refers to it any more.
    if (replaced) await deleteUpload(replaced.storedName)
    return created
  } catch (error) {
    await deleteUpload(storedName)
    throw error
  }
}

export async function findAttachment(user: UserView, id: string) {
  const attachment = await prisma.attachment.findFirst({
    where: { id, execution: visibleTo(user) },
    select: { ...attachmentSelect, storedName: true, executionId: true },
  })
  if (!attachment) throw new HttpError(404, ATTACHMENT_NOT_FOUND)
  return attachment
}

export async function removeAttachment(user: UserView, id: string): Promise<void> {
  const { executionId, storedName } = await findAttachment(user, id)
  await prisma.$transaction(async (tx) => {
    await lockOwnDraft(tx, user, executionId)
    await tx.attachment.deleteMany({ where: { id } })
  })
  await deleteUpload(storedName)
}
