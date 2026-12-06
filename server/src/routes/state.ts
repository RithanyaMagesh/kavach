import type { FastifyInstance } from 'fastify'
import { pool } from '../db.js'

export function mapAlertRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    cycloneName: String(r.cyclone_name),
    severity: String(r.severity),
    windKmh: Number(r.wind_kmh),
    leaveBy: String(r.leave_by),
    issuedAt: Number(r.issued_at),
    landfallAt: Number(r.landfall_at),
    active: Boolean(r.active),
    endedAt: r.ended_at ? Number(r.ended_at) : null,
  }
}

export function mapShelterRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    name: String(r.name),
    short: String(r.short),
    distanceM: Number(r.distance_m),
    walkMin: Number(r.walk_min),
    stepFree: Boolean(r.step_free),
    accessibleToilet: Boolean(r.accessible_toilet),
    signInterpreter: Boolean(r.sign_interpreter),
    capacity: Number(r.capacity),
    occupied: Number(r.occupied),
    open: Boolean(r.open),
    note: r.note ? String(r.note) : undefined,
    updatedAt: Number(r.updated_at),
  }
}

export async function stateRoutes(app: FastifyInstance) {
  app.get('/api/state', async () => {
    const [alertRes, sheltersRes] = await Promise.all([
      pool.query('SELECT * FROM alerts WHERE active = TRUE ORDER BY issued_at DESC LIMIT 1'),
      pool.query('SELECT * FROM shelters ORDER BY distance_m ASC'),
    ])
    return {
      serverNow: Date.now(),
      activeAlert: alertRes.rows[0] ? mapAlertRow(alertRes.rows[0]) : null,
      shelters: sheltersRes.rows.map(mapShelterRow),
    }
  })
}
