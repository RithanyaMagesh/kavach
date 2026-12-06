CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  cyclone_name TEXT NOT NULL,
  severity TEXT NOT NULL,
  wind_kmh INTEGER NOT NULL,
  leave_by TEXT NOT NULL,
  issued_at BIGINT NOT NULL,
  landfall_at BIGINT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  ended_at BIGINT
);

CREATE TABLE IF NOT EXISTS sos_events (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'received',
  needs_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  shelter_id TEXT,
  message TEXT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS shelters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short TEXT NOT NULL,
  distance_m INTEGER NOT NULL,
  walk_min INTEGER NOT NULL,
  step_free BOOLEAN NOT NULL,
  accessible_toilet BOOLEAN NOT NULL,
  sign_interpreter BOOLEAN NOT NULL,
  capacity INTEGER NOT NULL,
  occupied INTEGER NOT NULL,
  open BOOLEAN NOT NULL,
  note TEXT,
  updated_at BIGINT NOT NULL
);
