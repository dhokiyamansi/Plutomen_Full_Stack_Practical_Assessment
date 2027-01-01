import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import type { TestProject } from 'vitest/node'

/** Creates the test database if needed and applies the migrations. Removes uploads afterwards. */
export default function setup({ config }: TestProject) {
  execFileSync('npx', ['--no-install', 'prisma', 'migrate', 'deploy'], { stdio: 'pipe', env: process.env })
  const uploadsDir = config.env.UPLOADS_DIR
  if (!uploadsDir) throw new Error('UPLOADS_DIR is not set in vitest.config.ts')
  return () => rmSync(uploadsDir, { recursive: true, force: true })
}
