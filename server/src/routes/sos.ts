import { randomUUID } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { pool } from '../db.js'
import { hub } from '../realtime.js'
import { CancelSosSchema, CreateSosSchema } from '../schemas.js'

export function mapSosRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    clientId: String(r.client_id),
    idempotencyKey: String(r.idempotency_key),
    status: String(r.status),
    needs: (r.needs_json ?? {}) as Record<string, boolean>,
    shelterId: r.shelter_id ? String(r.shelter_id) : null,
    message: r.message ? String(r.message) : null,
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }
}

export async function sosRoutes(app: FastifyInstance) {
  app.post('/api/sos', async (req, reply) => {
    const parsed = CreateSosSchema.safeParse(req.body)
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid SOS payload', issues: parsed.error.issues })

    const { clientId, idempotencyKey, needs, shelterId, message } = parsed.data
    const existing = await pool.query('SELECT * FROM sos_events WHERE idempotency_key = $1 LIMIT 1', [idempotencyKey])
    if (existing.rows[0]) {
      return mapSosRow(existing.rows[0])
    }

    const now = Date.now()
    const id = randomUUID()
    const inserted = await pool.query(
      `INSERT INTO sos_events (id, client_id, idempotency_key, status, needs_json, shelter_id, message, created_at, updated_at)
       VALUES ($1,$2,$3,'received',$4,$5,$6,$7,$8)
       RETURNING *`,
      [id, clientId, idempotencyKey, JSON.stringify(needs ?? {}), shelterId ?? null, message ?? null, now, now],
    )
    const record = mapSosRow(inserted.rows[0])
    hub.publish('sos.created', record, { clientId })
    return reply.code(201).send(record)
  })

  app.get('/api/sos/:id', async (req, reply) => {
    const { id } = req.params as { id: string }
    const res = await pool.query('SELECT * FROM sos_events WHERE id = $1 LIMIT 1', [id])
    if (!res.rows[0]) return reply.code(404).send({ error: 'SOS not found' })
    return mapSosRow(res.rows[0])
  })

  app.post('/api/sos/:id/cancel', async (req, reply) => {
    const { id } = req.params as { id: string }
    const parsed = CancelSosSchema.safeParse(req.body)
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid request' })

    const res = await pool.query('SELECT * FROM sos_events WHERE id = $1 LIMIT 1', [id])
    const row = res.rows[0]
    if (!row) return reply.code(404).send({ error: 'SOS not found' })
    if (String(row.client_id) !== parsed.data.clientId) {
      return reply.code(403).send({ error: 'Ownership mismatch' })
    }

    const updated = await pool.query(
      `UPDATE sos_events SET status = 'cancelled', updated_at = $2 WHERE id = $1 RETURNING *`,
      [id, Date.now()],
    )
    const record = mapSosRow(updated.rows[0])
    hub.publish('sos.updated', record, { clientId: record.clientId })
    return record
  })
}
