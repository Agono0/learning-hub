/**
 * StudyRoom Durable Object — manages real-time study sessions, the shared room
 * timer, participant presence and room chat.
 *
 * The timer is server-authoritative (AMB-803): this object owns a SharedTimer,
 * only the host (or anyone, when the room sets permission 'anyone') may start,
 * pause or resume a block, and a storage alarm ends a running block on time even
 * when nobody is connected. Clients render from `room.timer` plus a measured
 * clock offset; they never decide when a block ends.
 */
import {
  ROOM_MAX_PARTICIPANTS,
  WS_MAX_MESSAGE_CHARS,
  parseJoinParticipant,
  parseRoomInit,
} from './validation'
import {
  JOIN_ASSERTION_MAX_TTL_MS,
  joinAssertionPayload,
  verifyIdentityPayload,
} from '@learning-hub/core/identity-crypto'
import { lookupRegistered, type IdentityEnv } from './signed-request'
import {
  filterContentSafety,
  type StudyRoomParticipant,
  type StudyRoomState,
} from '@learning-hub/core/online'
import {
  IDLE_TIMER,
  clampBlockMs,
  pauseBlock,
  resumeBlock,
  roomBlockMs,
  settleTimer,
  startBlock,
} from '@learning-hub/core/ambient/shared-timer'

interface WsSessionAttachment {
  participantId?: string
}

/** Most unexpired join-assertion ids remembered per room; beyond this, joins are refused. */
const MAX_REMEMBERED_JTIS = 1000

/** The room object needs a clock it can be told about, so the timer rules stay testable. */
export type StudyRoomEnv = IdentityEnv & { now?: () => number }

/**
 * Rebuilds a stored room into the authoritative shape. Rooms written before the timer moved
 * server-side carry only `timerExpiresAt`; that instant becomes a running block with its real
 * duration, which is then settled against the clock. A block that ran out while the object was
 * evicted therefore comes back ended instead of resuming a dead timer.
 */
export function upgradeRoom(stored: StudyRoomState, nowMs: number): StudyRoomState {
  const room: StudyRoomState = { ...stored }
  // Clear stale participants on boot
  room.participants = []
  if (!room.timer) {
    const end = room.timerExpiresAt ? Date.parse(room.timerExpiresAt) : Number.NaN
    const durationMs = roomBlockMs(
      room.isBreak === true,
      room.pomodoroWorkMinutes,
      room.pomodoroBreakMinutes,
    )
    room.timer = Number.isFinite(end)
      ? { ...IDLE_TIMER, status: 'running', startedAtMs: end - durationMs, durationMs }
      : { ...IDLE_TIMER }
  }
  room.timer = settleTimer(room.timer, nowMs)
  if (room.hostId === undefined) room.hostId = null
  return room
}

/**
 * The reply for a code that no room was ever created under. A room object exists for any name the
 * platform derives, so "never created" has to be tracked explicitly; otherwise an unknown code
 * gets an empty room that looks real and the client joins nothing.
 */
function roomNotFound(): Response {
  return Response.json({ ok: false, error: 'room_not_found' }, { status: 404 })
}

export class StudyRoom {
  private state: DurableObjectState
  private room: StudyRoomState
  private env: StudyRoomEnv
  /** True once /init has created the room, or a stored room was restored on boot. */
  private initialized = false
  /** Settles when the boot-time restore has finished; every request waits for it. */
  private ready: Promise<unknown>

  constructor(state: DurableObjectState, env: StudyRoomEnv = {}) {
    this.state = state
    this.env = env
    this.room = {
      code: '------',
      title: 'Study Room',
      timerMode: 'pomodoro',
      pomodoroWorkMinutes: 25,
      pomodoroBreakMinutes: 5,
      isBreak: false,
      timer: { ...IDLE_TIMER },
      hostId: null,
      participants: [],
    }

    // Restore persisted state if available. A code that was never created has nothing stored, so
    // the object stays uninitialized and answers 404 rather than inventing an empty room.
    this.ready = this.state.blockConcurrencyWhile(async () => {
      const stored = await this.state.storage.get<StudyRoomState>('room')
      if (stored) {
        this.room = upgradeRoom(stored, this.nowMs())
        this.initialized = true
      }
    })
  }

  /** Server clock. Injected in tests; the platform clock in production. */
  private nowMs(): number {
    return this.env.now ? this.env.now() : Date.now()
  }

  async fetch(request: Request): Promise<Response> {
    // The boot restore decides whether this code ever had a room, so it must land first.
    await this.ready
    const url = new URL(request.url)

    // Room info endpoint (HTTP GET). The timer is settled against the server clock first, so a
    // block that ran out while the object slept is never reported as still running.
    if (request.method === 'GET' && url.pathname.endsWith('/info')) {
      if (!this.initialized) return roomNotFound()
      await this.settleRoomTimer()
      return Response.json({ ok: true, room: this.room, serverNowMs: this.nowMs() })
    }

    // Room init endpoint (HTTP POST). Settings come from the creator's request, so they are
    // validated rather than trusted; the timer always starts idle and the first joiner is host.
    if (request.method === 'POST' && url.pathname.endsWith('/init')) {
      const raw: unknown = await request.json().catch(() => null)
      const parsed = parseRoomInit(raw)
      if (!parsed.ok) return Response.json({ ok: false, error: parsed.error }, { status: 400 })
      const v = parsed.value
      this.room = {
        ...this.room,
        ...(v.code ? { code: v.code } : {}),
        title: v.title,
        topic: v.topic,
        timerMode: v.timerMode,
        pomodoroWorkMinutes: v.pomodoroWorkMinutes,
        pomodoroBreakMinutes: v.pomodoroBreakMinutes,
        isBreak: false,
        timer: { ...IDLE_TIMER, permission: v.permission },
        hostId: null,
        participants: [],
      }
      await this.state.storage.put('room', this.room)
      await this.state.storage.deleteAlarm()
      this.initialized = true
      return Response.json({ ok: true, room: this.room, serverNowMs: this.nowMs() })
    }

    // WebSocket Upgrade. A socket to a code that was never created is refused with the same 404,
    // so a wrong code never opens a socket that silently joins nothing.
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      if (!this.initialized) return roomNotFound()
      const pair = new WebSocketPair()
      const [client, server] = Object.values(pair)

      this.state.acceptWebSocket(server)
      return new Response(null, { status: 101, webSocket: client })
    }

    return new Response('Not Found', { status: 404 })
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string' || message.length > WS_MAX_MESSAGE_CHARS) return

    try {
      const data = JSON.parse(message)

      switch (data.type) {
        case 'join': {
          const attach = (ws.deserializeAttachment() as WsSessionAttachment | null) ?? {}
          // A socket joins once. It cannot switch to another identity afterwards.
          if (attach.participantId) break
          const who = await this.resolveJoinIdentity(ws, attach, data)
          if (!who.ok) {
            this.reject(ws, who.code)
            break
          }
          // Identity comes from the verified assertion or the server; the rest is validated.
          const input = (data.participant ?? {}) as Record<string, unknown>
          const v = parseJoinParticipant({
            ...input,
            id: who.id,
            alias: who.alias ?? input.alias,
          })
          if (!v.ok) break
          if (this.room.participants.length >= ROOM_MAX_PARTICIPANTS) {
            this.reject(ws, 'room_full')
            break
          }
          const p = {
            ...v.value,
            verified: who.verified,
            joinedAt: new Date().toISOString(),
          } as StudyRoomParticipant
          ws.serializeAttachment({ ...attach, participantId: p.id } as WsSessionAttachment)
          this.room.participants = [...this.room.participants.filter((x) => x.id !== p.id), p]
          // The first person in the room hosts the timer; a late joiner never takes it over.
          if (!this.room.hostId) this.room.hostId = p.id
          this.room.timer = settleTimer(this.room.timer, this.nowMs())
          // A client cannot know the id the server chose for it (anonymous joins get one here),
          // so it is told once, on this socket, which participant and which host it is.
          try {
            ws.send(
              JSON.stringify({
                type: 'welcome',
                participantId: p.id,
                hostId: this.room.hostId,
                serverNowMs: this.nowMs(),
              }),
            )
          } catch {
            // socket already gone; the state broadcast below still reaches the rest
          }
          await this.persistAndBroadcast()
          break
        }

        case 'timer_start': {
          await this.startTimer(ws, data.isBreak === true)
          break
        }

        case 'timer_pause': {
          await this.pauseTimer(ws)
          break
        }

        case 'timer_resume': {
          await this.resumeTimer(ws)
          break
        }

        case 'timer_toggle': {
          // Legacy frame from clients that predate the enforced timer. It keeps its old meaning
          // (flip work/break and start the new block) but goes through the same permission,
          // duration and alarm rules, so it cannot be used to bypass them.
          await this.startTimer(ws, !this.room.isBreak)
          break
        }

        case 'review_bump': {
          const attach = ws.deserializeAttachment() as WsSessionAttachment | null
          if (attach?.participantId) {
            const p = this.room.participants.find((x) => x.id === attach.participantId)
            if (p) {
              p.cardsReviewed += 1
              await this.persistAndBroadcast()
            }
          }
          break
        }

        case 'chat': {
          const attach = ws.deserializeAttachment() as WsSessionAttachment | null
          const p = this.room.participants.find((x) => x.id === attach?.participantId)
          if (p && typeof data.content === 'string') {
            const { clean } = filterContentSafety(data.content.slice(0, 500))
            const chatPayload = JSON.stringify({
              type: 'chat',
              message: {
                id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                roomCode: this.room.code,
                senderId: p.id,
                senderAlias: p.alias,
                senderVerified: p.verified === true,
                content: clean,
                sentAt: new Date().toISOString(),
              },
            })
            this.broadcastRaw(chatPayload)
          }
          break
        }

        case 'ping': {
          ws.send(JSON.stringify({ type: 'pong' }))
          break
        }
      }
    } catch {
      // Ignore malformed frames
    }
  }

  private reject(ws: WebSocket, code: string): void {
    try {
      ws.send(JSON.stringify({ type: 'error', code }))
      ws.close(1008, code)
    } catch {
      // socket already gone
    }
  }

  /**
   * Decides who a join is. No assertion: anonymous with a server-chosen random id (a client
   * can no longer choose its id, so it cannot replace someone else). A supplied assertion must
   * verify (audience, room, expiry, key registered, unique id not seen before) or the join is
   * refused: no downgrade. Duplicate or replayed joins never replace an existing participant.
   */
  private async resolveJoinIdentity(
    ws: WebSocket,
    attach: WsSessionAttachment,
    data: Record<string, unknown>,
  ): Promise<
    { ok: true; id: string; alias?: string; verified: boolean } | { ok: false; code: string }
  > {
    const a = data.assertion
    if (a === undefined || a === null) {
      const bytes = crypto.getRandomValues(new Uint8Array(8))
      return {
        ok: true,
        verified: false,
        id: `anon_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`,
      }
    }
    if (typeof a !== 'object') return { ok: false, code: 'invalid_assertion' }
    const { key, exp, jti, sig } = a as Record<string, unknown>
    const now = Date.now()
    if (
      typeof key !== 'string' ||
      typeof sig !== 'string' ||
      typeof jti !== 'string' ||
      typeof exp !== 'number' ||
      !Number.isInteger(exp) ||
      key.length > 512 ||
      sig.length > 256 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(key) ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(sig) ||
      !/^[A-Za-z0-9_-]{8,64}$/.test(jti) ||
      exp <= now ||
      exp - now > JOIN_ASSERTION_MAX_TTL_MS
    ) {
      return { ok: false, code: 'invalid_assertion' }
    }
    const host = this.env.EXPECTED_HOST
    if (!host) return { ok: false, code: 'audience_unconfigured' }
    const payload = joinAssertionPayload({ host, room: this.room.code, exp, jti })
    if (!(await verifyIdentityPayload(key, payload, sig))) {
      return { ok: false, code: 'invalid_assertion' }
    }
    const found = await lookupRegistered(this.env, key)
    if (found === 'unavailable') return { ok: false, code: 'identity_unavailable' }
    if (!found) return { ok: false, code: 'register_required' }

    // Check-and-consume under the storage gate so concurrent joins cannot both pass.
    return this.state.blockConcurrencyWhile(async () => {
      const seen = (await this.state.storage.get<Record<string, number>>('jtis')) ?? {}
      for (const [k, v] of Object.entries(seen)) if (v <= now) delete seen[k]
      if (seen[jti] !== undefined) return { ok: false as const, code: 'replayed' }
      if (Object.keys(seen).length >= MAX_REMEMBERED_JTIS)
        return { ok: false as const, code: 'busy' }
      const taken = this.state.getWebSockets().some((w) => {
        if (w === ws) return false
        const at = w.deserializeAttachment() as WsSessionAttachment | null
        return at?.participantId === found.id
      })
      // The id is spent even when refused: a refused assertion cannot be retried.
      seen[jti] = exp
      await this.state.storage.put('jtis', seen)
      if (taken) return { ok: false as const, code: 'already_joined' }
      return {
        ok: true as const,
        verified: true,
        id: found.id,
        alias: filterContentSafety(found.alias).clean,
      }
    })
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const attach = ws.deserializeAttachment() as WsSessionAttachment | null
    if (attach?.participantId) {
      this.room.participants = this.room.participants.filter((x) => x.id !== attach.participantId)
      // The host role passes to the longest-present participant. With nobody left it is unset,
      // so a later joiner becomes host instead of inheriting control of an empty room.
      if (this.room.hostId === attach.participantId) {
        const next = [...this.room.participants].sort((a, b) =>
          a.joinedAt.localeCompare(b.joinedAt),
        )[0]
        this.room.hostId = next ? next.id : null
      }
      await this.persistAndBroadcast()
    }
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.webSocketClose(ws)
  }

  /** The participant behind this socket, or null before it joined. */
  private actorOf(ws: WebSocket): string | null {
    const attach = ws.deserializeAttachment() as WsSessionAttachment | null
    return attach?.participantId ?? null
  }

  /** Refuses a timer frame without closing the socket: the room stays usable. */
  private sendTimerRefused(ws: WebSocket, reason: string): void {
    try {
      ws.send(JSON.stringify({ type: 'timer_refused', code: reason }))
    } catch {
      // socket already gone
    }
  }

  /** The block length comes from the room settings, never from the client. */
  private blockDuration(isBreak: boolean): number {
    return clampBlockMs(
      roomBlockMs(isBreak, this.room.pomodoroWorkMinutes, this.room.pomodoroBreakMinutes),
    )
  }

  /**
   * Starts a block on the server clock. A running block is settled first, so an expired one is
   * never extended by a late start, and the permission rule decides who may do it at all.
   */
  private async startTimer(ws: WebSocket, isBreak: boolean): Promise<void> {
    const actor = this.actorOf(ws)
    if (!actor) {
      this.sendTimerRefused(ws, 'not-allowed')
      return
    }
    const now = this.nowMs()
    const result = startBlock(
      settleTimer(this.room.timer, now),
      actor,
      this.room.hostId,
      this.blockDuration(isBreak),
      now,
    )
    if (!result.ok) {
      this.sendTimerRefused(ws, result.reason)
      return
    }
    this.room.timer = result.timer
    this.room.isBreak = isBreak
    await this.commitTimer()
  }

  private async pauseTimer(ws: WebSocket): Promise<void> {
    const actor = this.actorOf(ws)
    if (!actor) {
      this.sendTimerRefused(ws, 'not-allowed')
      return
    }
    const result = pauseBlock(this.room.timer, actor, this.room.hostId, this.nowMs())
    if (!result.ok) {
      this.sendTimerRefused(ws, result.reason)
      return
    }
    this.room.timer = result.timer
    await this.commitTimer()
  }

  private async resumeTimer(ws: WebSocket): Promise<void> {
    const actor = this.actorOf(ws)
    if (!actor) {
      this.sendTimerRefused(ws, 'not-allowed')
      return
    }
    const result = resumeBlock(this.room.timer, actor, this.room.hostId, this.nowMs())
    if (!result.ok) {
      this.sendTimerRefused(ws, result.reason)
      return
    }
    this.room.timer = result.timer
    await this.commitTimer()
  }

  /** Persists, tells everyone, and moves the alarm to the block's real end. */
  private async commitTimer(): Promise<void> {
    await this.persistAndBroadcast()
    await this.scheduleAlarm()
  }

  /** One alarm per room, at the running block's end; none while paused, idle or ended. */
  private async scheduleAlarm(): Promise<void> {
    const timer = this.room.timer
    if (timer.status === 'running' && timer.startedAtMs !== null) {
      await this.state.storage.setAlarm(timer.startedAtMs + timer.durationMs)
      return
    }
    await this.state.storage.deleteAlarm()
  }

  /** Ends a block whose time is up. Returns true when this call changed the room. */
  private async settleRoomTimer(): Promise<boolean> {
    const settled = settleTimer(this.room.timer, this.nowMs())
    if (settled === this.room.timer) return false
    this.room.timer = settled
    await this.persistAndBroadcast()
    await this.scheduleAlarm()
    return true
  }

  /**
   * The platform alarm: a block ends on time whether or not anyone is connected. Without it a
   * room whose members all closed their tabs would keep a finished block "running" forever.
   */
  async alarm(): Promise<void> {
    await this.settleRoomTimer()
  }

  private async persistAndBroadcast(): Promise<void> {
    await this.state.storage.put('room', this.room)
    // The server clock rides along with every state frame so clients can measure their offset
    // and render the same number without trusting their own clock.
    this.broadcastRaw(JSON.stringify({ type: 'state', room: this.room, serverNowMs: this.nowMs() }))
  }

  private broadcastRaw(payload: string): void {
    const sockets = this.state.getWebSockets()
    for (const ws of sockets) {
      try {
        ws.send(payload)
      } catch {
        // ignore dead socket
      }
    }
  }
}
