import { createApp } from './app.js'
import { env } from './config/env.js'
import { prisma } from './lib/prisma.js'

const server = createApp().listen(env.port, '127.0.0.1', (error) => {
  if (error) throw error
  console.log(`API running on http://localhost:${env.port}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => void prisma.$disconnect())
  })
}
