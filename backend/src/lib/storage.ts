import { randomUUID } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { env } from '../config/env.js'

export const uploadPath = (storedName: string) => path.join(env.uploadsDir, storedName)

/** Saves a file under a random name, so names sent by users never reach the disk. */
export async function saveUpload(content: Buffer, extension: string): Promise<string> {
  const storedName = `${randomUUID()}${extension}`
  await mkdir(env.uploadsDir, { recursive: true })
  await writeFile(uploadPath(storedName), content)
  return storedName
}

/** A file left behind does no harm, so failing to delete one is only logged. */
export async function deleteUpload(storedName: string): Promise<void> {
  try {
    await rm(uploadPath(storedName), { force: true })
  } catch (error) {
    console.error(`Could not delete upload ${storedName}`, error)
  }
}
