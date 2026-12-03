/**
 * Input validation for public worker endpoints. Invalid input is refused with a message,
 * never silently clamped.
 *
 * Grounding for the numeric rules: the shared client schema (packages/core/src/share) types
 * weeklyXp as a non-negative integer with no upper bound, core levelFromXp defaults to a max
 * level of 50, and no client in this repo calls /stats/sync. So integer-ness and the lower
 * bounds follow the client contract; the upper bounds below are generous sanity limits that
 * the repo does not define, chosen only to keep absurd values off the public leaderboard.
 */
import { filterContentSafety } from '@learning-hub/core/online'
import {
  DEFAULT_ROOM_CAPACITY,
  MAX_ROOM_CAPACITY,
  MIN_ROOM_CAPACITY,
} from '@learning-hub/core/groups/room-host'

export const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/
export const STATS_LIMITS = {
  weeklyXp: 1_000_000,
  streak: 36_500,
  level: 10_000,
  alias: 40,
} as const

export type Validated<T> = { ok: true; value: T } | { ok: false; error: string }

function intIn(v: unknown, min: number, max: number): number | null {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null
}

export interface StatsSync {
  userId: string
  alias: string
  weeklyXp: number
  streak: number
  level: number
}

export function parseStatsSync(raw: unknown): Validated<StatsSync> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    return { ok: false, error: 'Invalid body' }
  const b = raw as Record<string, unknown>
  if (typeof b.userId !== 'string' || !ID_PATTERN.test(b.userId))
    return { ok: false, error: 'userId must be 1-64 letters, digits, - or _' }
  if (typeof b.alias !== 'string' || b.alias.trim().length === 0 || b.alias.length > 200)
    return { ok: false, error: 'alias required (max 40 characters)' }
  const weeklyXp = intIn(b.weeklyXp, 0, STATS_LIMITS.weeklyXp)
  const streak = intIn(b.streak, 0, STATS_LIMITS.streak)
  const level = intIn(b.level, 1, STATS_LIMITS.level)
  if (weeklyXp === null) return { ok: false, error: 'weeklyXp must be an integer 0-1000000' }
  if (streak === null) return { ok: false, error: 'streak must be an integer 0-36500' }
  if (level === null) return { ok: false, error: 'level must be an integer 1-10000' }
  const { clean } = filterContentSafety(b.alias.trim().slice(0, STATS_LIMITS.alias))
  return { ok: true, value: { userId: b.userId, alias: clean, weeklyXp, streak, level } }
}

export const WS_MAX_MESSAGE_CHARS = 4096
export const ROOM_MAX_PARTICIPANTS = 50
/** Longest block a room may run: the core MAX_BLOCK_MS (4 h) expressed in minutes. */
export const ROOM_MAX_BLOCK_MINUTES = 240

export interface RoomInit {
  code?: string
  title: string
  topic?: string
  timerMode: 'pomodoro' | 'freeform'
  pomodoroWorkMinutes: number
  pomodoroBreakMinutes: number
  permission: 'host' | 'anyone'
  /** Seats the room states before anyone joins (spec SOC-1301). */
  capacity: number
}

/**
 * Room settings, validated before they reach the room object. The block length decides when the
 * server ends a block, so minutes are refused outside 1..240 rather than clamped silently.
 */
export function parseRoomInit(raw: unknown): Validated<RoomInit> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    return { ok: false, error: 'Invalid body' }
  const b = raw as Record<string, unknown>
  if (typeof b.title !== 'string' || b.title.trim().length === 0 || b.title.length > 200)
    return { ok: false, error: 'title required (max 80 characters)' }
  if (b.topic !== undefined && (typeof b.topic !== 'string' || b.topic.length > 200))
    return { ok: false, error: 'topic must be a string (max 80 characters)' }
  const code =
    typeof b.code === 'string' && /^[A-Za-z0-9_-]{4,32}$/.test(b.code) ? b.code : undefined
  const timerMode = b.timerMode === undefined ? 'pomodoro' : b.timerMode
  if (timerMode !== 'pomodoro' && timerMode !== 'freeform')
    return { ok: false, error: 'timerMode must be pomodoro or freeform' }
  const permission = b.permission === undefined ? 'host' : b.permission
  if (permission !== 'host' && permission !== 'anyone')
    return { ok: false, error: 'permission must be host or anyone' }
  const work = intIn(b.pomodoroWorkMinutes, 1, ROOM_MAX_BLOCK_MINUTES)
  const rest = intIn(b.pomodoroBreakMinutes, 1, ROOM_MAX_BLOCK_MINUTES)
  // Absent means the default; a number outside the range the room can seat is refused with the
  // range rather than clamped, so a creator is never silently given a different room.
  const capacity =
    b.capacity === undefined
      ? DEFAULT_ROOM_CAPACITY
      : intIn(b.capacity, MIN_ROOM_CAPACITY, MAX_ROOM_CAPACITY)
  if (capacity === null)
    return {
      ok: false,
      error: `capacity must be an integer ${MIN_ROOM_CAPACITY}-${MAX_ROOM_CAPACITY}`,
    }
  if (work === null) return { ok: false, error: 'pomodoroWorkMinutes must be an integer 1-240' }
  if (rest === null) return { ok: false, error: 'pomodoroBreakMinutes must be an integer 1-240' }
  const { clean: title } = filterContentSafety(b.title.trim().slice(0, 80))
  const topic = b.topic === undefined ? undefined : filterContentSafety(b.topic.slice(0, 80)).clean
  return {
    ok: true,
    value: {
      code,
      title,
      topic,
      timerMode,
      pomodoroWorkMinutes: work,
      pomodoroBreakMinutes: rest,
      permission,
      capacity,
    },
  }
}

/**
 * A host action from a socket (spec SOC-1301 to SOC-1304). Every field is validated here; the
 * rules themselves live in `@learning-hub/core/groups/room-host`, which the room object applies.
 * The actor is never taken from the frame: it is the participant the socket joined as.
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

export function parseHostAction(raw: unknown): Validated<HostAction> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    return { ok: false, error: 'invalid_action' }
  const b = raw as Record<string, unknown>
  switch (b.action) {
    case 'capacity': {
      const value = intIn(b.value, MIN_ROOM_CAPACITY, MAX_ROOM_CAPACITY)
      if (value === null)
        return {
          ok: false,
          error: `capacity must be an integer ${MIN_ROOM_CAPACITY}-${MAX_ROOM_CAPACITY}`,
        }
      return { ok: true, value: { action: 'capacity', value } }
    }
    case 'lock': {
      if (typeof b.locked !== 'boolean') return { ok: false, error: 'locked must be a boolean' }
      return { ok: true, value: { action: 'lock', locked: b.locked } }
    }
    case 'mute':
    case 'unmute':
    case 'remove':
    case 'co_host':
    case 'unco_host':
    case 'admit': {
      if (typeof b.target !== 'string' || !ID_PATTERN.test(b.target))
        return { ok: false, error: 'target must be a participant id' }
      return { ok: true, value: { action: b.action, target: b.target } }
    }
    default:
      return { ok: false, error: 'unknown action' }
  }
}
const STATUSES = ['studying', 'break', 'idle']

export interface JoinParticipant {
  id: string
  alias: string
  avatar?: string
  status: string
  streak: number
  cardsReviewed: number
}

export function parseJoinParticipant(raw: unknown): Validated<JoinParticipant> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    return { ok: false, error: 'participant' }
  const p = raw as Record<string, unknown>
  if (typeof p.id !== 'string' || !ID_PATTERN.test(p.id)) return { ok: false, error: 'id' }
  if (typeof p.alias !== 'string' || p.alias.trim().length === 0 || p.alias.length > 200)
    return { ok: false, error: 'alias' }
  if (p.avatar !== undefined && (typeof p.avatar !== 'string' || p.avatar.length > 16))
    return { ok: false, error: 'avatar' }
  const status = p.status === undefined ? 'studying' : p.status
  if (typeof status !== 'string' || !STATUSES.includes(status))
    return { ok: false, error: 'status' }
  const streak = p.streak === undefined ? 0 : intIn(p.streak, 0, STATS_LIMITS.streak)
  const cards = p.cardsReviewed === undefined ? 0 : intIn(p.cardsReviewed, 0, 1_000_000)
  if (streak === null || cards === null) return { ok: false, error: 'numbers' }
  const { clean } = filterContentSafety(p.alias.trim().slice(0, STATS_LIMITS.alias))
  return {
    ok: true,
    value: {
      id: p.id,
      alias: clean,
      avatar: p.avatar as string | undefined,
      status,
      streak,
      cardsReviewed: cards,
    },
  }
}
