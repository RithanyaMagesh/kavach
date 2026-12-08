import type { FastifyInstance } from 'fastify'
import { config } from '../config.js'
import { extractAdminToken, isValidAdminToken } from '../lib/auth.js'
import { hub } from '../realtime.js'

export async function streamRoutes(app: FastifyInstance) {
  app.get('/api/stream', async (req, reply) => {
    const q = req.query as { clientId?: string }
    const clientId = typeof q.clientId === 'string' && q.clientId.length >= 4 ? q.clientId : undefined
    const isAdmin = isValidAdminToken(extractAdminToken(req))
    const lastEventId = typeof req.headers['last-event-id'] === 'string' ? req.headers['last-event-id'] : undefined

    const origin = req.headers.origin
    const allowOrigin = origin && (origin === config.FRONTEND_ORIGIN || config.FRONTEND_ORIGIN === '*') ? origin : config.FRONTEND_ORIGIN

    reply.hijack()
    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': allowOrigin,
      'Access-Control-Allow-Credentials': 'true',
    })

    reply.raw.write(`event: connected\ndata: ${JSON.stringify({ serverNow: Date.now(), isAdmin })}\n\n`)

    const unsubscribe = hub.subscribe({ reply, clientId, isAdmin, lastEventId })
    req.raw.on('close', unsubscribe)

    return reply
  })
}
