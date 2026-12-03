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
  parseHostAction,
  parseJoinParticipant,
  parseRoomInit,
  type HostAction,
  type JoinParticipant,
} from './validation'
import {
  DEFAULT_ROOM_CAPACITY,
  SEAT_OFFER_MS,
  addCoHost,
  admitWaiting,
  decideRoomJoin,
  handOverIfAway,
  leaveQueue,
  moderateParticipant,
  offerSeat,
  queuePosition,
  removeCoHost,
  setCapacity,
  setLocked,
  unmuteParticipant,
  useAdmission,
  type HostError,
  type RoomAdmission,
  type RoomSnapshot,
} from '@learning-hub/core/groups/room-host'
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
  /** Set while this socket waits for a seat instead of holding one. */
  queuedId?: string
  /** Whether the queued person joined with a verified key, carried to the seat they accept. */
  queuedVerified?: boolean
}

/** How many removals one room remembers. Beyond this the oldest are forgotten. */
const MAX_REMEMBERED_REMOVALS = 200

/** How long a waiting place is held for someone with no socket open. */
const QUEUE_ENTRY_TTL_MS = 15 * 60_000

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
  // Waiting people and per-session host state belong to sockets, and the sockets are gone when
  // the object is rebuilt. Removals stay: they are the room's own record, not a session's.
  room.queue = []
  room.mutedIds = []
  room.coHostIds = []
  room.removedIds = room.removedIds ?? []
  // Rooms written before capacity existed open at the default rather than at zero seats.
  room.capacity =
    typeof room.capacity === 'number' && room.capacity >= 1 ? room.capacity : DEFAULT_ROOM_CAPACITY
  room.locked = room.locked === true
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

/**
 * One host action, applied by the shared rules. The actor is the participant the socket joined
 * as; it is never taken from the frame, so a client cannot act as someone else.
 */
function runHostRule(
  room: RoomSnapshot,
  actor: string,
  action: Exclude<HostAction, { action: 'admit' }>,
  now: number,
): { ok: true; room: RoomSnapshot } | { ok: false; error: HostError } {
  switch (action.action) {
    case 'capacity':
      return setCapacity(room, actor, action.value)
    case 'lock':
      return setLocked(room, actor, action.locked)
    case 'mute':
      return moderateParticipant(room, actor, action.target, 'mute')
    case 'unmute':
      return unmuteParticipant(room, actor, action.target)
    case 'remove':
      return moderateParticipant(room, actor, action.target, 'remove')
    case 'co_host':
      return addCoHost(room, actor, action.target)
    case 'unco_host':
      return removeCoHost(room, actor, action.target)
  }
}

export class StudyRoom {
  private state: DurableObjectState
  private room: StudyRoomState
  private env: StudyRoomEnv
  /** True once /init has created the room, or a stored room was restored on boot. */
  private initialized = false
  /** Settles when the boot-time restore has finished; every request waits for it. */
  private ready: Promise<unknown>
  /** Single-use admissions the host granted while the room is locked (spec SOC-1304). */
  private admissions: RoomAdmission[] = []
  /** Last frame or heartbeat per participant, for the host-away handover. */
  private lastSeen = new Map<string, number>()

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
      capacity: DEFAULT_ROOM_CAPACITY,
      locked: false,
      queue: [],
      mutedIds: [],
      removedIds: [],
      coHostIds: [],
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
      const admissions = await this.state.storage.get<RoomAdmission[]>('admissions')
      this.admissions = Array.isArray(admissions) ? admissions : []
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
        capacity: v.capacity,
        locked: false,
        queue: [],
        mutedIds: [],
        removedIds: [],
        coHostIds: [],
        participants: [],
      }
      // A re-initialised room starts with no admissions and nobody remembered as removed.
      this.admissions = []
      this.lastSeen.clear()
      await this.state.storage.put('admissions', this.admissions)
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

    let data: Record<string, unknown>
    try {
      const parsed: unknown = JSON.parse(message)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        this.sendTo(ws, { type: 'frame_refused', code: 'invalid_frame' })
        return
      }
      data = parsed as Record<string, unknown>
    } catch {
      // Malformed JSON is the client's mistake and it is told so; it is not silence.
      this.sendTo(ws, { type: 'frame_refused', code: 'invalid_json' })
      return
    }

    try {
      await this.dispatch(ws, data)
    } catch (err) {
      // A throwing handler used to vanish here, and a vanished handler is a button that quietly
      // does nothing. The frame type and the room go to the log, and the socket is told the frame
      // failed, so the screen can say so instead of waiting for a state that never comes.
      console.error('study-room frame failed', {
        room: this.room.code,
        frame: String(data.type ?? ''),
        error: err instanceof Error ? err.message : String(err),
      })
      this.sendTo(ws, {
        type: 'frame_refused',
        code: 'internal_error',
        frame: String(data.type ?? ''),
      })
    }
  }

  /** One parsed frame, dispatched by type. A throw here is caught by `webSocketMessage`. */
  private async dispatch(ws: WebSocket, data: Record<string, unknown>): Promise<void> {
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
          // The room's own rules decide this join: a locked room refuses, a full one puts the
          // person in the queue with a position, and a removed one is refused with that reason.
          const decision = decideRoomJoin(this.snapshot(), who.id, this.nowMs())
          if (decision.result === 'refused') {
            this.reject(ws, decision.reason === 'locked' ? 'room_locked' : 'removed_by_host')
            break
          }
          if (decision.result === 'queued') {
            await this.waitForSeat(ws, attach, who.id, v.value.alias, who.verified)
            break
          }
          // A locked room admits only with a live admission, and that admission is spent once.
          if (this.room.locked) {
            const used = useAdmission(this.admissions, who.id, this.nowMs())
            if (!used.ok) {
              this.reject(ws, 'room_locked')
              break
            }
            this.admissions = used.admissions
            await this.state.storage.put('admissions', this.admissions)
          }
          await this.seat(ws, attach, v.value, who.verified)
          break
        }

        case 'queue_accept': {
          await this.acceptSeat(ws, data)
          break
        }

        case 'queue_leave': {
          const attach = (ws.deserializeAttachment() as WsSessionAttachment | null) ?? {}
          if (attach.participantId || !attach.queuedId) break
          this.commitSnapshot(leaveQueue(this.snapshot(), attach.queuedId))
          this.sendTo(ws, { type: 'queue_left' })
          await this.persistAndBroadcast()
          break
        }

        case 'host_action': {
          const parsed = parseHostAction(data)
          const actor = this.actorOf(ws)
          if (!parsed.ok) {
            this.sendTo(ws, { type: 'host_refused', code: 'invalid_action', detail: parsed.error })
            break
          }
          if (!actor) {
            this.sendTo(ws, { type: 'host_refused', code: 'not_allowed' })
            break
          }
          await this.applyHostAction(ws, actor, parsed.value)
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
          // A muted participant keeps their seat and hears everyone; only their own messages stop.
          if (p && this.room.mutedIds.includes(p.id)) {
            this.sendTo(ws, { type: 'chat_refused', code: 'muted' })
            break
          }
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
          const actor = this.actorOf(ws)
          if (actor) {
            this.lastSeen.set(actor, this.nowMs())
            // A host away past the window hands the room to the earliest co-host, so a room
            // whose host closed the tab is not stuck without controls.
            if (await this.settleHostAway()) {
              await this.persistAndBroadcast()
              await this.scheduleAlarm()
            }
          }
          this.sendTo(ws, { type: 'pong' })
          break
        }
    }
  }

  /** One frame to one socket. A dead socket is ignored; the broadcast still reaches the rest. */
  private sendTo(ws: WebSocket, payload: Record<string, unknown>): void {
    try {
      ws.send(JSON.stringify(payload))
    } catch {
      // socket already gone
    }
  }

  /**
   * The room as the rules see it: roles, mute, queue and removals in one plain snapshot. The rules
   * in `@learning-hub/core/groups/room-host` are pure, so they are applied here rather than
   * re-implemented against the stored shape.
   */
  private snapshot(): RoomSnapshot {
    const now = this.nowMs()
    return {
      capacity: this.room.capacity,
      locked: this.room.locked,
      participants: this.room.participants.map((p) => {
        const joined = Date.parse(p.joinedAt)
        return {
          userId: p.id,
          alias: p.alias,
          role:
            this.room.hostId === p.id
              ? ('host' as const)
              : this.room.coHostIds.includes(p.id)
                ? ('co_host' as const)
                : ('participant' as const),
          muted: this.room.mutedIds.includes(p.id),
          joinedAt: Number.isFinite(joined) ? joined : now,
          lastSeenAt: this.lastSeen.get(p.id) ?? (Number.isFinite(joined) ? joined : now),
        }
      }),
      queue: this.room.queue.map((q) => ({ userId: q.id, offeredAt: q.offeredAt })),
      removed: this.room.removedIds,
      admissions: this.admissions,
    }
  }

  /**
   * Writes a rule result back onto the stored room. Participant records keep their identity,
   * status and review count: the snapshot only carries what the rules decide about them.
   */
  private commitSnapshot(snap: RoomSnapshot): void {
    const kept = new Map(this.room.participants.map((p) => [p.id, p]))
    this.room.participants = snap.participants
      .map((p) => kept.get(p.userId))
      .filter((p): p is StudyRoomParticipant => p !== undefined)
    this.room.capacity = snap.capacity
    this.room.locked = snap.locked
    this.room.mutedIds = snap.participants.filter((p) => p.muted).map((p) => p.userId)
    this.room.coHostIds = snap.participants
      .filter((p) => p.role === 'co_host')
      .map((p) => p.userId)
    this.room.hostId = snap.participants.find((p) => p.role === 'host')?.userId ?? null
    const waiting = new Map(this.room.queue.map((q) => [q.id, q]))
    this.room.queue = snap.queue.map((q) => {
      const known = waiting.get(q.userId)
      return {
        id: q.userId,
        alias: known?.alias ?? 'Learner',
        requestedAt: known?.requestedAt ?? this.nowMs(),
        offeredAt: q.offeredAt,
      }
    })
    this.room.removedIds = snap.removed.slice(-MAX_REMEMBERED_REMOVALS)
  }

  /** Puts a joined person in the room and tells that socket who it is. */
  private async seat(
    ws: WebSocket,
    attach: WsSessionAttachment,
    value: JoinParticipant,
    verified: boolean,
  ): Promise<void> {
    const p = {
      ...value,
      verified,
      joinedAt: new Date().toISOString(),
    } as StudyRoomParticipant
    ws.serializeAttachment({ ...attach, participantId: p.id } as WsSessionAttachment)
    this.room.participants = [...this.room.participants.filter((x) => x.id !== p.id), p]
    this.room.queue = this.room.queue.filter((q) => q.id !== p.id)
    this.lastSeen.set(p.id, this.nowMs())
    // The first person in the room hosts the timer; a late joiner never takes it over.
    if (!this.room.hostId) this.room.hostId = p.id
    this.room.timer = settleTimer(this.room.timer, this.nowMs())
    // A client cannot know the id the server chose for it (anonymous joins get one here),
    // so it is told once, on this socket, which participant and which host it is.
    this.sendTo(ws, {
      type: 'welcome',
      participantId: p.id,
      hostId: this.room.hostId,
      serverNowMs: this.nowMs(),
    })
    await this.persistAndBroadcast()
  }

  /**
   * A full or locked room puts the person in the queue with their position. The socket stays
   * open: it is how a seat offer reaches them, and the position survives a reconnect because the
   * id is the one the server gave them.
   */
  private async waitForSeat(
    ws: WebSocket,
    attach: WsSessionAttachment,
    id: string,
    alias: string,
    verified: boolean,
  ): Promise<void> {
    const now = this.nowMs()
    if (!this.room.queue.some((q) => q.id === id)) {
      this.room.queue = [...this.room.queue, { id, alias, requestedAt: now, offeredAt: null }]
    }
    ws.serializeAttachment({
      ...attach,
      queuedId: id,
      queuedVerified: verified,
    } as WsSessionAttachment)
    this.sendTo(ws, {
      type: 'queued',
      position: queuePosition(this.snapshot(), id),
      capacity: this.room.capacity,
      waiting: this.room.queue.length,
      canAccept: this.room.queue.find((q) => q.id === id)?.offeredAt != null,
    })
    await this.persistAndBroadcast()
    await this.scheduleAlarm()
  }

  /** A waiting person takes the seat that was offered to them, if it is still open. */
  private async acceptSeat(ws: WebSocket, data: Record<string, unknown>): Promise<void> {
    const attach = (ws.deserializeAttachment() as WsSessionAttachment | null) ?? {}
    if (attach.participantId || !attach.queuedId) return
    const entry = this.room.queue.find((q) => q.id === attach.queuedId)
    if (!entry) {
      this.sendTo(ws, { type: 'queue_refused', code: 'not_waiting' })
      return
    }
    const now = this.nowMs()
    if (entry.offeredAt === null || now - entry.offeredAt >= SEAT_OFFER_MS) {
      // The offer lapsed. Settling it here also hands the seat to the next person waiting.
      await this.offerSeats()
      this.sendTo(ws, { type: 'queue_refused', code: 'no_offer' })
      await this.persistAndBroadcast()
      await this.scheduleAlarm()
      return
    }
    const input = (data.participant ?? {}) as Record<string, unknown>
    // The alias is the one the room stored when they started waiting, never this frame's.
    const v = parseJoinParticipant({ ...input, id: entry.id, alias: entry.alias })
    if (!v.ok) {
      this.sendTo(ws, { type: 'queue_refused', code: 'invalid_participant' })
      return
    }
    if (this.room.participants.length >= this.room.capacity) {
      this.sendTo(ws, { type: 'queue_refused', code: 'room_full' })
      return
    }
    await this.seat(ws, attach, v.value, attach.queuedVerified === true)
    await this.scheduleAlarm()
  }

  /** Applies one host action through the rules and tells the actor when it was refused. */
  private async applyHostAction(
    ws: WebSocket,
    actor: string,
    action: HostAction,
  ): Promise<void> {
    if (action.action === 'admit') {
      // A waiting person is offered the seat itself, not a token they would have to spend by
      // joining again: their own socket is told, and they take it like any other offer.
      const admitted = admitWaiting(this.snapshot(), actor, action.target, this.nowMs())
      if (!admitted.ok) {
        this.sendTo(ws, { type: 'host_refused', ...admitted.error })
        return
      }
      this.commitSnapshot(admitted.room)
      if (admitted.offered) this.offerSeatTo(action.target)
      await this.persistAndBroadcast()
      await this.scheduleAlarm()
      return
    }
    const outcome = runHostRule(this.snapshot(), actor, action, this.nowMs())
    if (!outcome.ok) {
      this.sendTo(ws, { type: 'host_refused', ...outcome.error })
      return
    }
    this.commitSnapshot(outcome.room)
    if (action.action === 'remove') this.closeParticipant(action.target, 'removed_by_host')
    if (action.action === 'remove' || action.action === 'capacity') await this.offerSeats()
    await this.persistAndBroadcast()
    await this.scheduleAlarm()
  }

  /** Tells one waiting person their seat is held, on every socket they hold. */
  private offerSeatTo(userId: string): void {
    for (const socket of this.state.getWebSockets()) {
      const at = socket.deserializeAttachment() as WsSessionAttachment | null
      if (at?.queuedId !== userId) continue
      this.sendTo(socket, {
        type: 'seat_offered',
        expiresInMs: SEAT_OFFER_MS,
        capacity: this.room.capacity,
      })
    }
  }

  /** Hands a freed seat to the first waiting person and tells that socket alone. */
  private async offerSeats(): Promise<void> {
    const before = this.room.queue.map((q) => `${q.id}:${q.offeredAt ?? ''}`).join('|')
    const result = offerSeat(this.snapshot(), this.nowMs())
    this.commitSnapshot(result.room)
    const after = this.room.queue.map((q) => `${q.id}:${q.offeredAt ?? ''}`).join('|')
    if (!result.offeredTo || before === after) return
    this.offerSeatTo(result.offeredTo)
  }

  /** Ends one participant's session on every socket they hold. */
  private closeParticipant(id: string, code: string): void {
    for (const socket of this.state.getWebSockets()) {
      const at = socket.deserializeAttachment() as WsSessionAttachment | null
      if (at?.participantId !== id) continue
      try {
        socket.close(1008, code)
      } catch {
        // already closed
      }
    }
  }

  /** Moves the room off a host who has been away past the window. True when it changed hands. */
  private async settleHostAway(): Promise<boolean> {
    const before = this.room.hostId
    const handed = handOverIfAway(this.snapshot(), this.nowMs())
    const after = handed.participants.find((p) => p.role === 'host')?.userId ?? null
    if (after === before) return false
    this.commitSnapshot(handed)
    return true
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
    if (!attach?.participantId) return
    this.room.participants = this.room.participants.filter((x) => x.id !== attach.participantId)
    this.lastSeen.delete(attach.participantId)
    // The host role passes to the longest-present participant. With nobody left it is unset,
    // so a later joiner becomes host instead of inheriting control of an empty room.
    if (this.room.hostId === attach.participantId) {
      const next = [...this.room.participants].sort((a, b) => a.joinedAt.localeCompare(b.joinedAt))[0]
      this.room.hostId = next ? next.id : null
    }
    // A seat just came free: the first person waiting is offered it.
    await this.offerSeats()
    await this.persistAndBroadcast()
    await this.scheduleAlarm()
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

  /**
   * One alarm per room, at the next thing that happens on its own: the end of a running block,
   * or the lapse of the earliest seat offer. None while the room is idle with nobody waiting.
   */
  private async scheduleAlarm(): Promise<void> {
    const timer = this.room.timer
    const next: number[] = []
    if (timer.status === 'running' && timer.startedAtMs !== null) {
      next.push(timer.startedAtMs + timer.durationMs)
    }
    for (const q of this.room.queue) {
      if (q.offeredAt !== null) next.push(q.offeredAt + SEAT_OFFER_MS)
    }
    if (next.length === 0) {
      await this.state.storage.deleteAlarm()
      return
    }
    await this.state.storage.setAlarm(Math.min(...next))
  }

  /**
   * Drops waiting places that can no longer be reached: nobody holds a socket for them and they
   * have been waiting past the window. A live waiter is never dropped, and the seat offer to a
   * person who is still connected is what gets settled by the alarm.
   */
  private pruneQueue(): void {
    const now = this.nowMs()
    const live = new Set(
      this.state
        .getWebSockets()
        .map((ws) => (ws.deserializeAttachment() as WsSessionAttachment | null)?.queuedId)
        .filter((id): id is string => typeof id === 'string'),
    )
    this.room.queue = this.room.queue.filter(
      (q) => live.has(q.id) || now - q.requestedAt < QUEUE_ENTRY_TTL_MS,
    )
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
    const timerChanged = await this.settleRoomTimer()
    const before = this.queueSignature()
    this.pruneQueue()
    // A lapsed seat offer frees the seat for the next person waiting.
    await this.offerSeats()
    const hostChanged = await this.settleHostAway()
    if (!timerChanged && (hostChanged || before !== this.queueSignature())) {
      await this.persistAndBroadcast()
    }
    await this.scheduleAlarm()
  }

  /** The queue as one comparable string, so an alarm only broadcasts when something moved. */
  private queueSignature(): string {
    return this.room.queue.map((q) => `${q.id}:${q.offeredAt ?? ''}`).join(',')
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
