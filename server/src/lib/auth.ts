import { timingSafeEqual } from 'node:crypto'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { config } from '../config.js'

export const ADMIN_COOKIE = 'kavach_admin'

export function isValidAdminToken(candidate: string | undefined): boolean {
  if (!candidate) return false
  const a = Buffer.from(candidate)
  const b = Buffer.from(config.ADMIN_TOKEN)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export function extractAdminToken(req: FastifyRequest): string | undefined {
  const auth = req.headers.authorization
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim()
  }
  const cookie = req.cookies?.[ADMIN_COOKIE]
  return typeof cookie === 'string' ? cookie : undefined
}

export async function requireAdmin(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const token = extractAdminToken(req)
  if (!isValidAdminToken(token)) {
    reply.code(401).send({ error: 'Unauthorized' })
  }
}
