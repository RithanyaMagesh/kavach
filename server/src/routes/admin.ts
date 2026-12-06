import { randomUUID } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { pool, resetDemoData } from '../db.js'
import { ADMIN_COOKIE, isValidAdminToken, requireAdmin } from '../lib/auth.js'
import { hub } from '../realtime.js'
import { AdminLoginSchema, CreateAlertSchema, UpdateShelterSchema, UpdateSosSchema } from '../schemas.js'
import { mapSosRow } from './sos.js'
import { mapAlertRow, mapShelterRow } from './state.js'

export async function adminRoutes(app: FastifyInstance) {
  app.post('/api/admin/login', async (req, reply) => {
    const parsed = AdminLoginSchema.safeParse(req.body)
    if (!parsed.success || !isValidAdminToken(parsed.data.token)) {
      return reply.code(401).send({ error: 'Invalid admin token' })
    }
    reply.setCookie(ADMIN_COOKIE, parsed.data.token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 12,
    })
    return { ok: true }
  })

  app.post('/api/admin/logout', async (_req, reply) => {
    reply.clearCookie(ADMIN_COOKIE, { path: '/' })
    return { ok: true }
  })

  app.register(async (authed) => {
    authed.addHook('preHandler', requireAdmin)

    authed.post('/api/admin/alerts', async (req, reply) => {
      const parsed = CreateAlertSchema.safeParse(req.body ?? {})
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid alert payload' })
      const now = Date.now()
      const { cycloneName, severity, windKmh, leaveBy, minutesToLandfall } = parsed.data
      await pool.query('UPDATE alerts SET active = FALSE, ended_at = $1 WHERE active = TRUE', [now])
      const id = randomUUID()
      const landfallAt = now + minutesToLandfall * 60_000
      const res = await pool.query(
        `INSERT INTO alerts (id, cyclone_name, severity, wind_kmh, leave_by, issued_at, landfall_at, active)
         VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE) RETURNING *`,
        [id, cycloneName, severity, windKmh, leaveBy, now, landfallAt],
      )
      const alert = mapAlertRow(res.rows[0])
      hub.publish('alert.issued', { alert, serverNow: now }, 'broadcast')
      return reply.code(201).send(alert)
    })

    authed.post('/api/admin/alerts/:id/end', async (req, reply) => {
      const { id } = req.params as { id: string }
      const now = Date.now()
      const res = await pool.query(
        `UPDATE alerts SET active = FALSE, ended_at = $2 WHERE id = $1 RETURNING *`,
        [id, now],
      )
      if (!res.rows[0]) return reply.code(404).send({ error: 'Alert not found' })
      const alert = mapAlertRow(res.rows[0])
      hub.publish('alert.ended', { alert, serverNow: now }, 'broadcast')
      return alert
    })

    authed.get('/api/admin/sos', async () => {
      const res = await pool.query('SELECT * FROM sos_events ORDER BY created_at DESC LIMIT 100')
      return { items: res.rows.map(mapSosRow) }
    })

    authed.patch('/api/admin/sos/:id', async (req, reply) => {
      const { id } = req.params as { id: string }
      const parsed = UpdateSosSchema.safeParse(req.body)
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid status' })
      const res = await pool.query(
        `UPDATE sos_events SET status = $2, updated_at = $3 WHERE id = $1 RETURNING *`,
        [id, parsed.data.status, Date.now()],
      )
      if (!res.rows[0]) return reply.code(404).send({ error: 'SOS not found' })
      const record = mapSosRow(res.rows[0])
      hub.publish('sos.updated', record, { clientId: record.clientId })
      return record
    })

    authed.patch('/api/admin/shelters/:id', async (req, reply) => {
      const { id } = req.params as { id: string }
      const parsed = UpdateShelterSchema.safeParse(req.body)
      if (!parsed.success) return reply.code(400).send({ error: 'Invalid shelter update' })
      const current = await pool.query('SELECT * FROM shelters WHERE id = $1', [id])
      if (!current.rows[0]) return reply.code(404).send({ error: 'Shelter not found' })

      const cur = mapShelterRow(current.rows[0])
      const occupied = parsed.data.occupied ?? cur.occupied
      const open = parsed.data.open ?? cur.open
      const note = parsed.data.note !== undefined ? parsed.data.note : cur.note ?? null
      const res = await pool.query(
        `UPDATE shelters SET occupied = $2, open = $3, note = $4, updated_at = $5 WHERE id = $1 RETURNING *`,
        [id, Math.min(cur.capacity, occupied), open, note, Date.now()],
      )
      const shelter = mapShelterRow(res.rows[0])
      hub.publish('shelter.updated', shelter, 'broadcast')
      return shelter
    })

    authed.get('/api/admin/stats', async () => {
      const [alerts, sos, shelters] = await Promise.all([
        pool.query('SELECT COUNT(*)::int AS c FROM alerts WHERE active = TRUE'),
        pool.query("SELECT COUNT(*)::int AS c FROM sos_events WHERE status NOT IN ('resolved', 'cancelled')"),
        pool.query('SELECT COALESCE(SUM(capacity - occupied), 0)::int AS spaces FROM shelters WHERE open = TRUE'),
      ])
      return {
        activeAlerts: alerts.rows[0]?.c ?? 0,
        openSos: sos.rows[0]?.c ?? 0,
        availableSpaces: shelters.rows[0]?.spaces ?? 0,
        serverNow: Date.now(),
      }
    })

    authed.post('/api/admin/reset', async () => {
      await resetDemoData()
      hub.publish('state.reset', { serverNow: Date.now() }, 'broadcast')
      return { ok: true }
    })
  })
}
