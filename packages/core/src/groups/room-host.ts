/**
 * Room capacity, host roles, mute and remove, lock and admit, and the shared timer
 * (spec SOC-1301 to SOC-1304, SOC-1306). Pure state rules over a plain room snapshot.
 * Numbers marked proposal in the spec are named constants here and can be changed in one place.
 */

/** Proposals in the spec, not repo values. */
export const DEFAULT_ROOM_CAPACITY = 20
export const SEAT_OFFER_MS = 60_000
export const MAX_CO_HOSTS = 2
export const HOST_AWAY_MS = 5 * 60_000
export const ADMISSION_MS = 10 * 60_000

/**
 * The smallest and largest capacity a room may hold. The ceiling is the worker's own participant
 * cap (`ROOM_MAX_PARTICIPANTS`), so a host cannot set a number the room could never seat.
 */
export const MIN_ROOM_CAPACITY = 2
export const MAX_ROOM_CAPACITY = 50

export type RoomRole = 'host' | 'co_host' | 'participant'

export interface RoomParticipant {
  userId: string
  alias: string
  role: RoomRole
  muted: boolean
  joinedAt: number
  /** Last time the person was connected, for the host away rule. */
  lastSeenAt: number
}

export interface RoomAdmission {
  userId: string
  grantedAt: number
  used: boolean
}

export interface RoomSnapshot {
  capacity: number
  locked: boolean
  participants: RoomParticipant[]
  /** Waiting people in order, each with an optional seat offer time. */
  queue: { userId: string; offeredAt: number | null }[]
  removed: string[]
  admissions: RoomAdmission[]
}

/**
 * What a role is allowed to do (spec SOC-1301), which is a different vocabulary from `HostAction`
 * below: 'timer', 'topic' and 'end' are permissions no host-tool frame carries, and a participant
 * can hold the role 'co_host' without any action named after it. This one answers `mayDo`; that one
 * is what a socket sends.
 */
export type RoomAction =
  'timer' | 'lock' | 'mute' | 'remove' | 'topic' | 'capacity' | 'co_host' | 'end'

const HOST_ONLY: RoomAction[] = ['capacity', 'co_host', 'end']

/**
 * A host action from a socket (spec SOC-1301 to SOC-1304): the frame a room's host tools send and
 * the room object applies. Declared here, once, so the sender and the parser are checked against
 * the same union: renaming a member fails to compile on both ends instead of silently on one, which
 * is what two copies of the same literals allowed. The actor is never part of the frame; it is the
 * participant the socket joined as.
 */
export type HostAction =
  | { action: 'capacity'; value: number }
  | { action: 'lock'; locked: boolean }
  | { action: 'mute'; target: string }
  | { action: 'unmute'; target: string }
  | { action: 'remove'; target: string }
  | { action: 'co_host'; target: string }
  | { action: 'unco_host'; target: string }
  | { action: 'admit'; target: string }

/**
 * The frame a host tool puts on the socket: the action plus the type the room object dispatches on.
 * Kept next to `HostAction` so the senders, the parser and the tests that assert what was sent all
 * name one wire shape rather than spelling `{ type: 'host_action', ... }` out by hand.
 */
export type HostActionFrame = { type: 'host_action' } & HostAction

/*
 * Two places still spell a host frame out by hand, on purpose:
 *
 * `apps/worker/tests/study-room-host-tools.test.ts` writes `{ type: 'host_action', action: ... }`
 * literals. Typing them with `HostActionFrame` was tried and reverted: `scripts/typecheck-closure.mjs`
 * compiles every changed file against `apps/web/tsconfig.json`, and that test imports the room
 * object, whose chain needs Cloudflare's `D1Database`. The gate went red on
 * `apps/worker/src/signed-request.ts(20,8) TS2552: Cannot find name 'D1Database'`, which is the
 * gate's own red, not the test's. The worker's own `tsc-native --noEmit` does check that file, so
 * the vocabulary there is still checked on the worker side; it is the frame shape that is not.
 *
 * `RoomAction` above is a different vocabulary and cannot be this one: it answers `mayDo` for a
 * role, and carries 'timer', 'topic' and 'end', which no host-tool frame sends.
 */

/** Host and co-host share most controls. Only the host changes capacity, co-hosts or ends the room. */
export function mayDo(role: RoomRole, action: RoomAction): boolean {
  if (role === 'host') return true
  if (role === 'co_host') return !HOST_ONLY.includes(action)
  return false
}

export type JoinOutcome =
  | { result: 'joined' }
  | { result: 'queued'; position: number; capacity: number }
  | { result: 'refused'; reason: 'locked' | 'removed_by_host' }

/**
 * Decides a join. The lock and the code are separate checks and the lock message says locked, not
 * full. A removed person is refused with the stated reason. A named single use admission lets a
 * person in while locked.
 */
export function decideRoomJoin(room: RoomSnapshot, userId: string, now: number): JoinOutcome {
  if (room.removed.includes(userId)) return { result: 'refused', reason: 'removed_by_host' }
  if (room.participants.some((p) => p.userId === userId)) return { result: 'joined' }
  const queued = room.queue.findIndex((q) => q.userId === userId)
  if (queued >= 0) return { result: 'queued', position: queued, capacity: room.capacity }
  if (room.locked) {
    const adm = room.admissions.find(
      (a) => a.userId === userId && !a.used && now - a.grantedAt < ADMISSION_MS,
    )
    if (!adm) return { result: 'refused', reason: 'locked' }
    return { result: 'joined' }
  }
  if (room.participants.length < room.capacity && room.queue.length === 0)
    return { result: 'joined' }
  return { result: 'queued', position: room.queue.length, capacity: room.capacity }
}

/** Uses up an admission. A second use or an expired one is refused. */
export function useAdmission(
  admissions: RoomAdmission[],
  userId: string,
  now: number,
): { ok: boolean; admissions: RoomAdmission[] } {
  const hit = admissions.find(
    (a) => a.userId === userId && !a.used && now - a.grantedAt < ADMISSION_MS,
  )
  if (!hit) return { ok: false, admissions }
  return { ok: true, admissions: admissions.map((a) => (a === hit ? { ...a, used: true } : a)) }
}

export type HostError =
  | { code: 'not_allowed' }
  | { code: 'co_host_limit'; max: number }
  | { code: 'not_a_participant' }
  | { code: 'cannot_target_host' }
  /** A capacity outside the range the room can actually seat. The numbers are the whole answer. */
  | { code: 'capacity_out_of_range'; min: number; max: number }
  /** Nothing to do: the person is not muted, or no seat offer is open to them. */
  | { code: 'no_change' }
  /** Every seat is taken, so there is nothing to let this person into. */
  | { code: 'room_full' }
  /** The host removed this person earlier, so the room will not let them back in. */
  | { code: 'removed_by_host' }

function find(room: RoomSnapshot, userId: string) {
  return room.participants.find((p) => p.userId === userId)
}

export function addCoHost(
  room: RoomSnapshot,
  actor: string,
  target: string,
): { ok: true; room: RoomSnapshot } | { ok: false; error: HostError } {
  const a = find(room, actor)
  if (!a || !mayDo(a.role, 'co_host')) return { ok: false, error: { code: 'not_allowed' } }
  const t = find(room, target)
  if (!t) return { ok: false, error: { code: 'not_a_participant' } }
  const coHosts = room.participants.filter((p) => p.role === 'co_host').length
  if (t.role !== 'co_host' && coHosts >= MAX_CO_HOSTS) {
    return { ok: false, error: { code: 'co_host_limit', max: MAX_CO_HOSTS } }
  }
  return {
    ok: true,
    room: {
      ...room,
      participants: room.participants.map((p) =>
        p.userId === target && p.role === 'participant' ? { ...p, role: 'co_host' } : p,
      ),
    },
  }
}

export function setLocked(
  room: RoomSnapshot,
  actor: string,
  locked: boolean,
): { ok: true; room: RoomSnapshot } | { ok: false; error: HostError } {
  const a = find(room, actor)
  if (!a || !mayDo(a.role, 'lock')) return { ok: false, error: { code: 'not_allowed' } }
  return { ok: true, room: { ...room, locked } }
}

export function admitOne(
  room: RoomSnapshot,
  actor: string,
  userId: string,
  now: number,
): { ok: true; room: RoomSnapshot } | { ok: false; error: HostError } {
  const a = find(room, actor)
  if (!a || !mayDo(a.role, 'lock')) return { ok: false, error: { code: 'not_allowed' } }
  return {
    ok: true,
    room: { ...room, admissions: [...room.admissions, { userId, grantedAt: now, used: false }] },
  }
}

export function setCapacity(
  room: RoomSnapshot,
  actor: string,
  capacity: number,
): { ok: true; room: RoomSnapshot } | { ok: false; error: HostError } {
  const a = find(room, actor)
  if (!a || !mayDo(a.role, 'capacity')) return { ok: false, error: { code: 'not_allowed' } }
  // Out of range is refused with the range, not clamped silently: the host typed a number and
  // the room says which numbers it can seat.
  if (!Number.isInteger(capacity) || capacity < MIN_ROOM_CAPACITY || capacity > MAX_ROOM_CAPACITY) {
    return {
      ok: false,
      error: { code: 'capacity_out_of_range', min: MIN_ROOM_CAPACITY, max: MAX_ROOM_CAPACITY },
    }
  }
  return { ok: true, room: { ...room, capacity } }
}

/** Lifts a mute the host set. The person stayed in the room the whole time. */
export function unmuteParticipant(
  room: RoomSnapshot,
  actor: string,
  target: string,
): { ok: true; room: RoomSnapshot } | { ok: false; error: HostError } {
  const a = find(room, actor)
  if (!a || !mayDo(a.role, 'mute')) return { ok: false, error: { code: 'not_allowed' } }
  const t = find(room, target)
  if (!t) return { ok: false, error: { code: 'not_a_participant' } }
  if (!t.muted) return { ok: false, error: { code: 'no_change' } }
  return {
    ok: true,
    room: {
      ...room,
      participants: room.participants.map((p) =>
        p.userId === target ? { ...p, muted: false } : p,
      ),
    },
  }
}

/** Takes a person back off the host list. The host stays host. */
export function removeCoHost(
  room: RoomSnapshot,
  actor: string,
  target: string,
): { ok: true; room: RoomSnapshot } | { ok: false; error: HostError } {
  const a = find(room, actor)
  if (!a || !mayDo(a.role, 'co_host')) return { ok: false, error: { code: 'not_allowed' } }
  const t = find(room, target)
  if (!t) return { ok: false, error: { code: 'not_a_participant' } }
  if (t.role !== 'co_host') return { ok: false, error: { code: 'no_change' } }
  return {
    ok: true,
    room: {
      ...room,
      participants: room.participants.map((p) =>
        p.userId === target ? { ...p, role: 'participant' } : p,
      ),
    },
  }
}

/** The waiting person leaves the queue in one action (spec SOC-1301 rule 5). */
export function leaveQueue(room: RoomSnapshot, userId: string): RoomSnapshot {
  if (!room.queue.some((q) => q.userId === userId)) return room
  return { ...room, queue: room.queue.filter((q) => q.userId !== userId) }
}

/** How many people are ahead of this person, or -1 when they are not waiting at all. */
export function queuePosition(room: RoomSnapshot, userId: string): number {
  return room.queue.findIndex((q) => q.userId === userId)
}

/** Mute stops messages for the session; the person stays. Remove ends it and bars the next join. */
export function moderateParticipant(
  room: RoomSnapshot,
  actor: string,
  target: string,
  kind: 'mute' | 'remove',
): { ok: true; room: RoomSnapshot } | { ok: false; error: HostError } {
  const a = find(room, actor)
  if (!a || !mayDo(a.role, kind)) return { ok: false, error: { code: 'not_allowed' } }
  const t = find(room, target)
  if (!t) return { ok: false, error: { code: 'not_a_participant' } }
  if (t.role === 'host') return { ok: false, error: { code: 'cannot_target_host' } }
  if (kind === 'mute') {
    return {
      ok: true,
      room: {
        ...room,
        participants: room.participants.map((p) =>
          p.userId === target ? { ...p, muted: true } : p,
        ),
      },
    }
  }
  return {
    ok: true,
    room: {
      ...room,
      participants: room.participants.filter((p) => p.userId !== target),
      removed: [...room.removed, target],
    },
  }
}

/** A host away longer than the window hands the room to the earliest co-host. */
export function handOverIfAway(room: RoomSnapshot, now: number): RoomSnapshot {
  const host = room.participants.find((p) => p.role === 'host')
  if (!host || now - host.lastSeenAt <= HOST_AWAY_MS) return room
  const next = room.participants
    .filter((p) => p.role === 'co_host')
    .sort((x, y) => x.joinedAt - y.joinedAt)[0]
  if (!next) return room
  return {
    ...room,
    participants: room.participants.map((p) =>
      p.userId === next.userId
        ? { ...p, role: 'host' }
        : p.userId === host.userId
          ? { ...p, role: 'participant' }
          : p,
    ),
  }
}

/** Seats freed by leaving go to the first waiting person; offers lapse after the window. */
export function offerSeat(
  room: RoomSnapshot,
  now: number,
): { room: RoomSnapshot; offeredTo: string | null } {
  const lapsed = room.queue.filter(
    (q) => q.offeredAt !== null && now - q.offeredAt >= SEAT_OFFER_MS,
  )
  const queue = room.queue.filter((q) => !lapsed.includes(q))
  const out = queue.filter((q) => q.offeredAt !== null).length
  const free = room.capacity - room.participants.length - out
  const first = queue.find((q) => q.offeredAt === null)
  if (free <= 0 || !first) return { room: { ...room, queue }, offeredTo: null }
  return {
    room: { ...room, queue: queue.map((q) => (q === first ? { ...q, offeredAt: now } : q)) },
    offeredTo: first.userId,
  }
}

/**
 * Admits one named person, so the control the host presses always changes something.
 *
 * Someone already waiting is offered a free seat out of queue order, because the host picked them;
 * their own socket hears the offer and they take it. Anyone else gets a single-use admission that
 * lets their next join through the lock. With no seat free the room says so instead of granting
 * something that cannot be used.
 */
export function admitWaiting(
  room: RoomSnapshot,
  actor: string,
  userId: string,
  now: number,
): { ok: true; room: RoomSnapshot; offered: boolean } | { ok: false; error: HostError } {
  const a = find(room, actor)
  if (!a || !mayDo(a.role, 'lock')) return { ok: false, error: { code: 'not_allowed' } }
  const lapsed = room.queue.filter(
    (q) => q.offeredAt !== null && now - q.offeredAt >= SEAT_OFFER_MS,
  )
  const queue = room.queue.filter((q) => !lapsed.includes(q))
  const entry = queue.find((q) => q.userId === userId)
  if (!entry) {
    if (room.removed.includes(userId)) return { ok: false, error: { code: 'removed_by_host' } }
    const granted = admitOne(room, actor, userId, now)
    if (!granted.ok) return granted
    return { ok: true, room: { ...granted.room, queue }, offered: false }
  }
  if (entry.offeredAt !== null) return { ok: true, room: { ...room, queue }, offered: false }
  const held = queue.filter((q) => q.offeredAt !== null).length
  if (room.capacity - room.participants.length - held <= 0) {
    return { ok: false, error: { code: 'room_full' } }
  }
  return {
    ok: true,
    room: { ...room, queue: queue.map((q) => (q === entry ? { ...q, offeredAt: now } : q)) },
    offered: true,
  }
}

// ── Timer ───────────────────────────────────────────────────────────────────

export type TimerMode = 'pomodoro' | 'freeform'
export interface TimerState {
  mode: TimerMode
  phase: 'work' | 'break'
  /** Server timestamp when the running phase started (ms). */
  phaseStartedAt: number
  /** Planned phase length (ms), including any extension. */
  phaseMs: number
  paused: boolean
  /** Remaining ms when paused. */
  pausedRemainingMs: number | null
}

export const POMODORO_WORK_MS = 25 * 60_000
export const POMODORO_BREAK_MS = 5 * 60_000

/** Remaining time comes from the server timestamp, so a late join is not started over. */
export function timerRemaining(t: TimerState, now: number): number {
  if (t.paused) return Math.max(0, t.pausedRemainingMs ?? 0)
  return Math.max(0, t.phaseMs - (now - t.phaseStartedAt))
}

export function pauseTimer(t: TimerState, now: number): TimerState {
  if (t.paused) return t
  return { ...t, paused: true, pausedRemainingMs: timerRemaining(t, now) }
}

export function resumeTimer(t: TimerState, now: number): TimerState {
  if (!t.paused) return t
  const left = t.pausedRemainingMs ?? 0
  return { ...t, paused: false, pausedRemainingMs: null, phaseStartedAt: now - (t.phaseMs - left) }
}

/** Extending adds time to the running phase; it does not restart it. */
export function extendTimer(t: TimerState, addMs: number): TimerState {
  if (addMs <= 0) return t
  return {
    ...t,
    phaseMs: t.phaseMs + addMs,
    pausedRemainingMs: t.paused ? (t.pausedRemainingMs ?? 0) + addMs : null,
  }
}

/** Moves to the next phase of a pomodoro room; freeform rooms stay in work. */
export function nextPhase(t: TimerState, now: number): TimerState {
  if (t.mode === 'freeform') return t
  const phase = t.phase === 'work' ? 'break' : 'work'
  return {
    ...t,
    phase,
    phaseStartedAt: now,
    phaseMs: phase === 'work' ? POMODORO_WORK_MS : POMODORO_BREAK_MS,
    paused: false,
    pausedRemainingMs: null,
  }
}
