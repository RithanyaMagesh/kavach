import type { AccessibilityNeeds, ServerAlert, SosRecord } from '../engine/types'

export const apiBase = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''
export const hasBackend = apiBase.length > 0

const CLIENT_KEY = 'kavach:clientId'
const QUEUE_KEY = 'kavach:sosQueue'

let memoryClientId: string | null = null

export function getClientId(): string {
  if (memoryClientId) return memoryClientId
  try {
    const existing = localStorage.getItem(CLIENT_KEY)
    if (existing && existing.length >= 4) {
      memoryClientId = existing
      return existing
    }
    const created = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    localStorage.setItem(CLIENT_KEY, created)
    memoryClientId = created
    return created
  } catch {
    memoryClientId = `k-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    return memoryClientId
  }
}

export interface RemoteShelter {
  id: string
  occupied: number
  open: boolean
  note?: string
}

export interface RemoteState {
  serverNow: number
  activeAlert: ServerAlert | null
  shelters: RemoteShelter[]
}

export interface QueuedSos {
  idempotencyKey: string
  needs: AccessibilityNeeds
  shelterId: string
  message?: string
  createdAt: number
}

export function loadSosQueue(): QueuedSos[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    return raw ? (JSON.parse(raw) as QueuedSos[]) : []
  } catch {
    return []
  }
}

function saveSosQueue(q: QueuedSos[]) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(q))
  } catch {
    /* ignore */
  }
}

async function fetchJson<T>(path: string, init?: RequestInit, timeoutMs = 3000): Promise<T | null> {
  if (!hasBackend) return null
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`${apiBase}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export function fetchState(): Promise<RemoteState | null> {
  return fetchJson<RemoteState>('/api/state')
}

export async function submitSos(payload: QueuedSos): Promise<SosRecord | null> {
  const res = await fetchJson<SosRecord>('/api/sos', {
    method: 'POST',
    body: JSON.stringify({
      clientId: getClientId(),
      idempotencyKey: payload.idempotencyKey,
      needs: payload.needs,
      shelterId: payload.shelterId,
      message: payload.message,
    }),
  })
  if (!res && hasBackend) {
    const q = loadSosQueue()
    if (!q.some((x) => x.idempotencyKey === payload.idempotencyKey)) {
      saveSosQueue([...q, payload])
    }
  }
  return res
}

export async function flushSosQueue(): Promise<SosRecord | null> {
  if (!hasBackend) return null
  const q = loadSosQueue()
  if (q.length === 0) return null
  let latest: SosRecord | null = null
  const remaining: QueuedSos[] = []
  for (const item of q) {
    const res = await fetchJson<SosRecord>('/api/sos', {
      method: 'POST',
      body: JSON.stringify({
        clientId: getClientId(),
        idempotencyKey: item.idempotencyKey,
        needs: item.needs,
        shelterId: item.shelterId,
        message: item.message,
      }),
    })
    if (res) latest = res
    else remaining.push(item)
  }
  saveSosQueue(remaining)
  return latest
}

export function cancelSosRemote(id: string): Promise<SosRecord | null> {
  return fetchJson<SosRecord>(`/api/sos/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ clientId: getClientId() }),
  })
}

export function checkinShelterRemote(shelterId: string): Promise<RemoteShelter | null> {
  return fetchJson<RemoteShelter>(`/api/shelters/${encodeURIComponent(shelterId)}/checkin`, {
    method: 'POST',
    body: JSON.stringify({ clientId: getClientId(), count: 1 }),
  })
}
