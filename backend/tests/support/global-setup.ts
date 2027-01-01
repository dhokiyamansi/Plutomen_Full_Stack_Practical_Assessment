import { execFileSync } from 'node:child_process'

/** Creates the test database if needed and applies the migrations. */
export default function setup() {
  execFileSync('npx', ['--no-install', 'prisma', 'migrate', 'deploy'], { stdio: 'pipe', env: process.env })
}
