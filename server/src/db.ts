import { readFileSync } from 'node:fs'
import { Pool } from 'pg'
import { config } from './config.js'
import { SEED_SHELTERS } from './seed.js'

const needsSsl = config.DATABASE_URL.includes('neon.tech') || config.DATABASE_URL.includes('sslmode=require')

export const pool = new Pool({
  connectionString: config.DATABASE_URL,
  max: 10,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
})

export async function initDb(): Promise<void> {
  const schemaPath = new URL('./schema.sql', import.meta.url)
  const sql = readFileSync(schemaPath, 'utf8')
  await pool.query(sql)
  await seedShelters()
}

export async function seedShelters(): Promise<void> {
  const now = Date.now()
  for (const s of SEED_SHELTERS) {
    await pool.query(
      `INSERT INTO shelters (
        id, name, short, distance_m, walk_min, step_free, accessible_toilet,
        sign_interpreter, capacity, occupied, open, note, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      ON CONFLICT (id) DO NOTHING`,
      [
        s.id,
        s.name,
        s.short,
        s.distanceM,
        s.walkMin,
        s.stepFree,
        s.accessibleToilet,
        s.signInterpreter,
        s.capacity,
        s.occupied,
        s.open,
        s.note ?? null,
        now,
      ],
    )
  }
}

export async function resetDemoData(): Promise<void> {
  await pool.query('DELETE FROM sos_events')
  await pool.query('DELETE FROM alerts')
  await pool.query('DELETE FROM shelters')
  await seedShelters()
}
