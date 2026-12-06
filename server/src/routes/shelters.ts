import type { FastifyInstance } from 'fastify'
import { pool } from '../db.js'
import { hub } from '../realtime.js'
import { CheckinShelterSchema } from '../schemas.js'
import { mapShelterRow } from './state.js'

export async function shelterRoutes(app: FastifyInstance) {
  app.post('/api/shelters/:id/checkin', async (req, reply) => {
    const { id } = req.params as { id: string }
    const parsed = CheckinShelterSchema.safeParse(req.body)
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid checkin payload' })

    const now = Date.now()
    const res = await pool.query(
      `UPDATE shelters
       SET occupied = LEAST(capacity, occupied + $2),
           open = CASE WHEN occupied + $2 >= capacity THEN FALSE ELSE open END,
           note = CASE WHEN occupied + $2 >= capacity THEN 'Full' ELSE note END,
           updated_at = $3
       WHERE id = $1 AND open = TRUE
       RETURNING *`,
      [id, parsed.data.count, now],
    )
    if (!res.rows[0]) {
      return reply.code(409).send({ error: 'Shelter is closed or not found' })
    }
    const shelter = mapShelterRow(res.rows[0])
    hub.publish('shelter.updated', shelter, 'broadcast')
    return shelter
  })
}
