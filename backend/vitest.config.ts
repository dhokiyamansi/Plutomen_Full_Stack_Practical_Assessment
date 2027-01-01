import { existsSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

if (existsSync('.env')) process.loadEnvFile('.env')

// Tests empty their tables, so they get a database of their own next to the real one.
const url = new URL(process.env.DATABASE_URL ?? '')
url.pathname = '/checklist_test'
process.env.DATABASE_URL = url.href

export default defineConfig({
  test: {
    env: { DATABASE_URL: url.href },
    globalSetup: './tests/support/global-setup.ts',
    // The test files share one database.
    fileParallelism: false,
  },
})
