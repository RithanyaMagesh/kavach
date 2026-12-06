import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import Fastify from 'fastify'
import { fileURLToPath } from 'node:url'
import { config } from './config.js'
import { initDb, pool } from './db.js'
import { hub } from './realtime.js'
import { adminRoutes } from './routes/admin.js'
import { healthRoutes } from './routes/health.js'
import { shelterRoutes } from './routes/shelters.js'
import { sosRoutes } from './routes/sos.js'
import { stateRoutes } from './routes/state.js'
import { streamRoutes } from './routes/stream.js'

const app = Fastify({ logger: true })

await app.register(cors, {
  origin: config.FRONTEND_ORIGIN === '*' ? true : config.FRONTEND_ORIGIN.split(',').map((s) => s.trim()),
  credentials: true,
})

await app.register(cookie)
await app.register(rateLimit, {
  max: 120,
  timeWindow: '1 minute',
})

const adminDir = fileURLToPath(new URL('../admin', import.meta.url))
await app.register(fastifyStatic, {
  root: adminDir,
  prefix: '/admin/',
})

app.get('/admin', async (_req, reply) => reply.redirect('/admin/'))

await app.register(healthRoutes)
await app.register(stateRoutes)
await app.register(streamRoutes)
await app.register(sosRoutes)
await app.register(shelterRoutes)
await app.register(adminRoutes)

await initDb()
hub.start()

await app.listen({ port: config.PORT, host: '0.0.0.0' })

const shutdown = async () => {
  hub.stop()
  await app.close()
  await pool.end()
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
