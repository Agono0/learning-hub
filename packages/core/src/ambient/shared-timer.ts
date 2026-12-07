/**
 * Shared timer and presence rules for study rooms (AMB-802, AMB-803).
 *
 * Pure functions only. The server owns the timer (start, duration, state);
 * a client renders the time left from its own clock plus a measured offset,
 * and corrects drift by jumping, never by stretching a second. Nothing here
 * touches the network or a clock: every function takes the time it needs.
 */

import { z } from 'zod'

/* ---------------------------------------------------------------------- */
/* Presence (AMB-802)                                                      */
/* ---------------------------------------------------------------------- */

export const PRESENCE_MIN_INTERVAL_MS = 10_000
export const PRESENCE_LEAVE_WITHIN_MS = 15_000
export const PRESENCE_DROP_EXPIRY_MS = 60_000

export const PRESENCE_STATES = ['focus', 'break', 'idle', 'personal'] as const
export type PresenceState = (typeof PRESENCE_STATES)[number]

/** All a room may know about a person: a handle, a state and when they joined. */
export interface PresenceEntry {
  /** Null when the person joined hidden. */
  handle: string | null
  state: PresenceState
  joinedAt: string
}

/**
 * The handle shown to others. A hidden person has none ("someone studying").
 * Otherwise the league handle if there is one, else the generated name. A real
 * name appears only if the person typed it as the handle.
 */
export function presenceHandle(opts: {
  hidden: boolean
  leagueHandle?: string | null
  generated: string
}): string | null {
  if (opts.hidden) return null
  const league = opts.leagueHandle?.trim()
  return league ? league : opts.generated
}

/** True when an update may be sent: on a state change, or after the minimum gap. */
export function presenceUpdateAllowed(
  lastSentMs: number | null,
  nowMs: number,
  stateChanged: boolean,
): boolean {
  if (stateChanged || lastSentMs === null) return true
  return nowMs - lastSentMs >= PRESENCE_MIN_INTERVAL_MS
}

/** A dropped connection stops counting 60 seconds after the last sign of life. */
export function presenceExpired(lastSeenMs: number, nowMs: number): boolean {
  return nowMs - lastSeenMs >= PRESENCE_DROP_EXPIRY_MS
}

/**
 * Counts for the room strip. The total always includes hidden people, so a
 * room of hidden studiers still shows a participant count.
 */
export function summarizePresence(entries: readonly PresenceEntry[]): {
  total: number
  named: PresenceEntry[]
  hidden: number
} {
  const named = entries.filter((e) => e.handle !== null)
  return { total: entries.length, named, hidden: entries.length - named.length }
}

/* ---------------------------------------------------------------------- */
/* Shared timer (AMB-803)                                                  */
/* ---------------------------------------------------------------------- */

export const TIMER_OFFSET_REFRESH_MS = 60_000
export const TIMER_DRIFT_JUMP_MS = 2_000
export const ROOM_EMPTY_CLOSE_MS = 10 * 60_000

export type TimerPermission = 'host' | 'anyone'

export interface SharedTimer {
  status: 'idle' | 'running' | 'paused' | 'ended'
  /** Server clock, ms. When the running block began (shifted forward by a pause). */
  startedAtMs: number | null
  durationMs: number
  /** Set while paused: how long was left. */
  remainingAtPauseMs: number | null
  pausedBy: string | null
  startedBy: string | null
  permission: TimerPermission
}

export const IDLE_TIMER: SharedTimer = {
  status: 'idle',
  startedAtMs: null,
  durationMs: 0,
  remainingAtPauseMs: null,
  pausedBy: null,
  startedBy: null,
  permission: 'host',
}

/** Starting and pausing need the same permission (rules 3 and 5). */
export function canControlTimer(
  permission: TimerPermission,
  actorId: string,
  hostId: string | null,
): boolean {
  return permission === 'anyone' || (hostId !== null && actorId === hostId)
}

export type TimerResult =
  | { ok: true; timer: SharedTimer }
  | { ok: false; reason: 'not-allowed' | 'bad-duration' | 'not-running' | 'not-paused' }

export const MIN_BLOCK_MS = 60_000
export const MAX_BLOCK_MS = 4 * 60 * 60_000

/**
 * Wire schema for a stored room timer, so a corrupt value is rejected on the way in.
 *
 * #6305 deleted this as "a schema nothing parsed". It is parsed: `online/index.ts` composes it into
 * `roomStateSchema` as a defaulted field, and the module crashed on load without it. Restored.
 */
export const sharedTimerSchema = z.object({
  status: z.enum(['idle', 'running', 'paused', 'ended']),
  startedAtMs: z.number().nullable(),
  durationMs: z.number().nonnegative(),
  remainingAtPauseMs: z.number().nullable(),
  pausedBy: z.string().nullable(),
  startedBy: z.string().nullable(),
  permission: z.enum(['host', 'anyone']),
})

/** The length of a room block from its pomodoro settings, in ms. */
export function roomBlockMs(isBreak: boolean, workMinutes: number, breakMinutes: number): number {
  const minutes = isBreak ? breakMinutes : workMinutes
  return Number.isFinite(minutes) ? Math.round(minutes * 60_000) : 0
}

/** A block length the room may actually run: rounded, and inside the documented bounds. */
export function clampBlockMs(ms: number): number {
  if (!Number.isFinite(ms)) return MIN_BLOCK_MS
  return Math.min(MAX_BLOCK_MS, Math.max(MIN_BLOCK_MS, Math.round(ms)))
}

export function startBlock(
  timer: SharedTimer,
  actorId: string,
  hostId: string | null,
  durationMs: number,
  serverNowMs: number,
): TimerResult {
  if (!canControlTimer(timer.permission, actorId, hostId))
    return { ok: false, reason: 'not-allowed' }
  if (!Number.isFinite(durationMs) || durationMs < MIN_BLOCK_MS || durationMs > MAX_BLOCK_MS) {
    return { ok: false, reason: 'bad-duration' }
  }
  return {
    ok: true,
    timer: {
      ...timer,
      status: 'running',
      startedAtMs: serverNowMs,
      durationMs,
      remainingAtPauseMs: null,
      pausedBy: null,
      startedBy: actorId,
    },
  }
}

export function pauseBlock(
  timer: SharedTimer,
  actorId: string,
  hostId: string | null,
  serverNowMs: number,
): TimerResult {
  if (!canControlTimer(timer.permission, actorId, hostId))
    return { ok: false, reason: 'not-allowed' }
  const settled = settleTimer(timer, serverNowMs)
  if (settled.status !== 'running') return { ok: false, reason: 'not-running' }
  return {
    ok: true,
    timer: {
      ...settled,
      status: 'paused',
      remainingAtPauseMs: timeLeftMs(settled, serverNowMs),
      pausedBy: actorId,
    },
  }
}

export function resumeBlock(
  timer: SharedTimer,
  actorId: string,
  hostId: string | null,
  serverNowMs: number,
): TimerResult {
  if (!canControlTimer(timer.permission, actorId, hostId))
    return { ok: false, reason: 'not-allowed' }
  if (timer.status !== 'paused' || timer.remainingAtPauseMs === null)
    return { ok: false, reason: 'not-paused' }
  return {
    ok: true,
    timer: {
      ...timer,
      status: 'running',
      // Shift the start so that exactly the paused remainder is left.
      startedAtMs: serverNowMs - (timer.durationMs - timer.remainingAtPauseMs),
      remainingAtPauseMs: null,
      pausedBy: null,
    },
  }
}

/** Time left on the server clock. */
export function timeLeftMs(timer: SharedTimer, serverNowMs: number): number {
  if (timer.status === 'paused') return timer.remainingAtPauseMs ?? 0
  if (timer.status !== 'running' || timer.startedAtMs === null) return 0
  return Math.max(0, timer.durationMs - (serverNowMs - timer.startedAtMs))
}

/**
 * A running block ends when its time is up, whoever is connected (rule 6).
 * Call this on any read, or from an alarm, with the server clock.
 */
export function settleTimer(timer: SharedTimer, serverNowMs: number): SharedTimer {
  if (timer.status === 'running' && timeLeftMs(timer, serverNowMs) <= 0) {
    return { ...timer, status: 'ended', remainingAtPauseMs: 0 }
  }
  return timer
}

/* ---------------------------------------------------------------------- */
/* Clock offset and drift                                                  */
/* ---------------------------------------------------------------------- */

export interface OffsetSample {
  /** Client clock when the request left. */
  sentMs: number
  /** Server clock stamped on the reply. */
  serverMs: number
  /** Client clock when the reply arrived. */
  receivedMs: number
}

/**
 * Server clock minus client clock. Each sample assumes the reply took half the
 * round trip; the sample with the shortest round trip is the most trustworthy,
 * so it wins. Returns null when there is no usable sample.
 */
export function estimateOffsetMs(samples: readonly OffsetSample[]): number | null {
  let best: { rtt: number; offset: number } | null = null
  for (const s of samples) {
    const rtt = s.receivedMs - s.sentMs
    if (!Number.isFinite(rtt) || rtt < 0) continue
    const offset = s.serverMs + rtt / 2 - s.receivedMs
    if (!best || rtt < best.rtt) best = { rtt, offset }
  }
  return best ? Math.round(best.offset) : null
}

/** The offset is measured again every 60 seconds and on reconnect. */
export function offsetStale(
  lastMeasuredMs: number | null,
  nowMs: number,
  reconnected: boolean,
): boolean {
  return reconnected || lastMeasuredMs === null || nowMs - lastMeasuredMs >= TIMER_OFFSET_REFRESH_MS
}

/** What this client should show, from its own clock and the measured offset. */
export function displayedLeftMs(timer: SharedTimer, clientNowMs: number, offsetMs: number): number {
  return timeLeftMs(timer, clientNowMs + offsetMs)
}

/**
 * Keep the number on screen unless it is more than 2 seconds from the truth,
 * then jump to the truth. Seconds are never stretched or squeezed.
 */
export function correctDrift(shownMs: number, trueMs: number): number {
  return Math.abs(shownMs - trueMs) > TIMER_DRIFT_JUMP_MS ? trueMs : shownMs
}

/* ---------------------------------------------------------------------- */
/* Leaving the shared timer, and closing empty rooms                       */
/* ---------------------------------------------------------------------- */

/**
 * What presence shows for someone. Leaving the shared timer shows a personal
 * state, not the room's (rule 4).
 */
export function presenceFor(opts: {
  followingRoom: boolean
  timer: SharedTimer
  isBreak: boolean
}): PresenceState {
  if (!opts.followingRoom) return 'personal'
  if (opts.timer.status === 'running') return opts.isBreak ? 'break' : 'focus'
  return 'idle'
}

/** A room with nobody in it for 10 minutes closes and frees its code. */
export function roomShouldClose(emptySinceMs: number | null, nowMs: number): boolean {
  return emptySinceMs !== null && nowMs - emptySinceMs >= ROOM_EMPTY_CLOSE_MS
}
