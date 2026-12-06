import type { ConnectionStatus } from '../engine/types'
import { apiBase, getClientId, hasBackend } from './api'

export type StreamHandler = (event: string, data: unknown) => void

export function connectStream(onEvent: StreamHandler, onStatus: (status: ConnectionStatus) => void): () => void {
  if (!hasBackend || typeof EventSource === 'undefined') {
    onStatus('local')
    return () => undefined
  }

  onStatus('connecting')
  const url = `${apiBase}/api/stream?clientId=${encodeURIComponent(getClientId())}`
  const es = new EventSource(url)

  const handle = (name: string) => (e: MessageEvent) => {
    try {
      onEvent(name, JSON.parse(e.data))
    } catch {
      onEvent(name, null)
    }
  }

  es.addEventListener('connected', (e) => {
    onStatus('live')
    handle('connected')(e as MessageEvent)
  })

  for (const ev of ['alert.issued', 'alert.created', 'alert.ended', 'sos.created', 'sos.updated', 'shelter.updated', 'state.reset', 'sync.required']) {
    es.addEventListener(ev, handle(ev))
  }

  es.onerror = () => {
    onStatus(navigator.onLine ? 'connecting' : 'offline')
  }

  return () => {
    es.close()
  }
}
