import { existsSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'

const backendRoot = path.resolve(import.meta.dirname, '../..')
const envFile = path.join(backendRoot, '.env')
if (existsSync(envFile)) process.loadEnvFile(envFile)

const result = z
  .object({
    DATABASE_URL: z.string().min(1),
    PORT: z.coerce.number().int().positive().default(4000),
    JWT_SECRET: z.string().min(32),
    UPLOADS_DIR: z.string().min(1).default('uploads'),
  })
  .safeParse(process.env)

if (!result.success) {
  throw new Error(
    `Check backend/.env against backend/.env.example.\n${z.prettifyError(result.error)}`,
  )
}

export const env = {
  databaseUrl: result.data.DATABASE_URL,
  port: result.data.PORT,
  jwtSecret: result.data.JWT_SECRET,
  /** Private folder: files are only ever served through a scope-checked route. */
  uploadsDir: path.resolve(backendRoot, result.data.UPLOADS_DIR),
}
