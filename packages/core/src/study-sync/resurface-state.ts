/**
 * What the Resurface screen keeps for a learner: the excerpts they saved and the day's queue.
 * Stored as one versioned record per learner; each device caches it. See `reconcile.ts`.
 */
import type { HighlightRow } from '../reading'
import type { DailyQueue } from '../resurface/queue'
import { reconcile, type ReconcileRules } from './reconcile'

export const RESURFACE_LIMITS = { rows: 5000, textChars: 10_000, queue: 200 } as const

export interface ResurfaceState {
  rows: HighlightRow[]
  /** The queue built for `queue.day`; null until the first open of a day builds one. */
  queue: DailyQueue | null
}

export const EMPTY_RESURFACE: Readonly<ResurfaceState> = Object.freeze({ rows: [], queue: null })

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/
const ROW_ID_MAX = Number.MAX_SAFE_INTEGER

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const boundedString = (v: unknown, max: number): string | null =>
  typeof v === 'string' && v.length <= max ? v : null

const intInRange = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null

type Optional<T> = { ok: true; value: T | undefined } | { ok: false }

/** An optional nullable field: absent stays absent, null stays null, anything else must fit. */
function optionalNullable(v: unknown, check: (v: unknown) => boolean): Optional<string | null> {
  if (v === undefined) return { ok: true, value: undefined }
  if (v === null) return { ok: true, value: null }
  return typeof v === 'string' && check(v) ? { ok: true, value: v } : { ok: false }
}

const shortString = (v: unknown): boolean => typeof v === 'string' && v.length <= 40
const dayKey = (v: unknown): boolean => typeof v === 'string' && DAY_KEY.test(v)

function parseRow(raw: unknown): HighlightRow | null {
  if (!isObject(raw)) return null
  const id = intInRange(raw.id, 0, ROW_ID_MAX)
  const sourceId = intInRange(raw.sourceId, 0, ROW_ID_MAX)
  const text = boundedString(raw.text, RESURFACE_LIMITS.textChars)
  const strength = raw.strength
  if (id === null || sourceId === null || text === null) return null
  if (typeof strength !== 'number' || !Number.isFinite(strength)) return null
  if (strength < 0 || strength > 1) return null
  const triaged = raw.triaged
  if (triaged !== 0 && triaged !== 1 && triaged !== 2) return null
  const reviewed = optionalNullable(raw.lastReviewedAt, shortString)
  const shown = optionalNullable(raw.lastShownOn, dayKey)
  const snoozed = optionalNullable(raw.snoozedUntil, dayKey)
  if (!reviewed.ok || !shown.ok || !snoozed.ok) return null
  const row: HighlightRow = { id, sourceId, text, strength, triaged }
  if (reviewed.value !== undefined) row.lastReviewedAt = reviewed.value
  if (shown.value !== undefined) row.lastShownOn = shown.value
  if (snoozed.value !== undefined) row.snoozedUntil = snoozed.value
  return row
}

function parseQueueItem(raw: unknown): DailyQueue['items'][number] | null {
  if (!isObject(raw)) return null
  const id = intInRange(raw.id, 0, ROW_ID_MAX)
  const sourceId = intInRange(raw.sourceId, 0, ROW_ID_MAX)
  const text = boundedString(raw.text, RESURFACE_LIMITS.textChars)
  const weight = raw.weight
  if (id === null || sourceId === null || text === null) return null
  if (typeof weight !== 'number' || !Number.isFinite(weight)) return null
  return { id, text, sourceId, weight }
}

function boundedList<T>(raw: unknown, max: number, item: (v: unknown) => T | null): T[] | null {
  if (!Array.isArray(raw) || raw.length > max) return null
  const out: T[] = []
  for (const entry of raw) {
    const parsed = item(entry)
    if (parsed === null) return null
    out.push(parsed)
  }
  return out
}

type QueueField = { ok: true; value: DailyQueue | null } | { ok: false }

function parseQueueField(raw: unknown): QueueField {
  if (raw === null) return { ok: true, value: null }
  if (!isObject(raw)) return { ok: false }
  if (typeof raw.day !== 'string' || !DAY_KEY.test(raw.day)) return { ok: false }
  const items = boundedList(raw.items, RESURFACE_LIMITS.queue, parseQueueItem)
  if (items === null) return { ok: false }
  return { ok: true, value: { day: raw.day, items } }
}

/**
 * What a cache or a stored row holds, as a state, or null when it is not one.
 * Non-strict like the schema it replaced: unknown keys are dropped, not refused.
 */
export function parseResurfaceState(raw: unknown): ResurfaceState | null {
  if (!isObject(raw)) return null
  const rows = boundedList(raw.rows, RESURFACE_LIMITS.rows, parseRow)
  if (rows === null) return null
  const queue = parseQueueField(raw.queue)
  if (!queue.ok) return null
  return { rows, queue: queue.value }
}

/** Parse what a cache or a stored row holds into a state, or null when it is not one. */
export function parseResurface(raw: unknown): ResurfaceState | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null
  return parseResurfaceState({ ...EMPTY_RESURFACE, ...(raw as object) })
}

/**
 * The queue is fixed for its day, so two devices must not each keep their own. A newer day wins
 * outright. On the same day, an item decided on either device is gone from both: the merged queue
 * is this device's items that the server's queue still has. A null queue (an excerpt was added,
 * so the next open rebuilds) stays null: the rebuild already skips what was shown today.
 */
function resolveQueue(local: DailyQueue | null, server: DailyQueue | null): DailyQueue | null {
  if (!local || !server) return null
  if (local.day !== server.day) return local.day > server.day ? local : server
  const keep = new Set(server.items.map((i) => i.id))
  return { day: local.day, items: local.items.filter((i) => keep.has(i.id)) }
}

const RULES: ReconcileRules<ResurfaceState> = {
  rows: { kind: 'list', idOf: (r) => r.id },
  queue: { kind: 'value', resolve: resolveQueue },
}

/** Join this device's excerpts and queue with the server's. */
export function reconcileResurface(
  base: ResurfaceState | null,
  local: ResurfaceState,
  server: ResurfaceState,
) {
  return reconcile(base ?? { ...EMPTY_RESURFACE }, local, server, RULES)
}
