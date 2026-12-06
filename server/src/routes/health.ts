import type { FastifyInstance } from 'fastify'
import { pool } from '../db.js'

export async function healthRoutes(app: FastifyInstance) {
  app.get('/api/health', async (_req, reply) => {
    try {
      await pool.query('SELECT 1')
      return { ok: true, db: 'up', serverNow: Date.now() }
    } catch {
      return reply.code(503).send({ ok: false, db: 'down', serverNow: Date.now() })
    }
  })
}
