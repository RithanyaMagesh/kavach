import { randomUUID } from 'node:crypto'
import type { FastifyReply } from 'fastify'

export type TargetScope = 'broadcast' | 'admin' | { clientId: string }

interface BufferedEvent {
  seq: number
  id: string
  event: string
  data: string
  scope: TargetScope
}

interface ClientConn {
  id: string
  clientId?: string
  isAdmin: boolean
  reply: FastifyReply
}

const MAX_BUFFER = 200

class RealtimeHub {
  private readonly bootId = randomUUID().slice(0, 8)
  private seq = 0
  private buffer: BufferedEvent[] = []
  private clients = new Set<ClientConn>()
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null

  start() {
    if (this.heartbeatTimer) return
    this.heartbeatTimer = setInterval(() => {
      for (const c of this.clients) {
        try {
          c.reply.raw.write(': heartbeat\n\n')
        } catch {
          this.clients.delete(c)
        }
      }
    }, 15_000)
  }

  stop() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
    for (const c of this.clients) {
      try {
        c.reply.raw.end()
      } catch {
        /* ignore */
      }
    }
    this.clients.clear()
  }

  private matches(scope: TargetScope, conn: ClientConn): boolean {
    if (scope === 'broadcast') return true
    if (scope === 'admin') return conn.isAdmin
    return conn.isAdmin || conn.clientId === scope.clientId
  }

  publish(event: string, payload: unknown, scope: TargetScope = 'broadcast') {
    const seq = ++this.seq
    const id = `${this.bootId}-${seq}`
    const data = JSON.stringify(payload)
    const entry: BufferedEvent = { seq, id, event, data, scope }
    this.buffer.push(entry)
    if (this.buffer.length > MAX_BUFFER) {
      this.buffer.shift()
    }
    const frame = `id: ${id}\nevent: ${event}\ndata: ${data}\n\n`
    for (const c of this.clients) {
      if (!this.matches(scope, c)) continue
      try {
        c.reply.raw.write(frame)
      } catch {
        this.clients.delete(c)
      }
    }
  }

  subscribe(opts: { reply: FastifyReply; clientId?: string; isAdmin: boolean; lastEventId?: string }) {
    const conn: ClientConn = {
      id: randomUUID(),
      clientId: opts.clientId,
      isAdmin: opts.isAdmin,
      reply: opts.reply,
    }
    this.clients.add(conn)

    // Replay missed events if Last-Event-ID is from this boot and still in the ring buffer.
    if (opts.lastEventId) {
      const [boot, seqStr] = opts.lastEventId.split('-')
      const lastSeq = Number(seqStr)
      const earliestSeq = this.buffer[0]?.seq ?? this.seq + 1
      if (boot !== this.bootId || !Number.isFinite(lastSeq) || lastSeq < earliestSeq - 1) {
        opts.reply.raw.write(`event: sync.required\ndata: ${JSON.stringify({ reason: 'stale_cursor' })}\n\n`)
      } else {
        for (const ev of this.buffer) {
          if (ev.seq > lastSeq && this.matches(ev.scope, conn)) {
            opts.reply.raw.write(`id: ${ev.id}\nevent: ${ev.event}\ndata: ${ev.data}\n\n`)
          }
        }
      }
    }

    return () => {
      this.clients.delete(conn)
    }
  }
}

export const hub = new RealtimeHub()
