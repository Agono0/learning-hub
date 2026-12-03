/**
 * What the Resurface screen keeps for a learner: the excerpts they saved and the day's queue.
 * Stored as one versioned record per learner; each device caches it. See `reconcile.ts`.
 */
import { z } from 'zod'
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

const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const rowId = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)

export const resurfaceSchema: z.ZodType<ResurfaceState> = z.object({
  rows: z
    .array(
      z.object({
        id: rowId,
        sourceId: rowId,
        text: z.string().max(RESURFACE_LIMITS.textChars),
        strength: z.number().min(0).max(1),
        lastReviewedAt: z.string().max(40).nullable().optional(),
        triaged: z.union([z.literal(0), z.literal(1), z.literal(2)]),
        lastShownOn: dayKey.nullable().optional(),
        snoozedUntil: dayKey.nullable().optional(),
      }),
    )
    .max(RESURFACE_LIMITS.rows),
  queue: z
    .object({
      day: dayKey,
      items: z
        .array(
          z.object({
            id: rowId,
            text: z.string().max(RESURFACE_LIMITS.textChars),
            sourceId: rowId,
            weight: z.number(),
          }),
        )
        .max(RESURFACE_LIMITS.queue),
    })
    .nullable(),
}) as unknown as z.ZodType<ResurfaceState>

/** Parse what a cache or a stored row holds into a state, or null when it is not one. */
export function parseResurface(raw: unknown): ResurfaceState | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null
  const parsed = resurfaceSchema.safeParse({ ...EMPTY_RESURFACE, ...(raw as object) })
  return parsed.success ? parsed.data : null
}

/**
 * The queue is fixed for its day, so two devices must not each keep their own. A newer day wins
 * outright. On the same day, an item decided on either device is gone from both: the merged queue
 * is this device's items that the server's queue still has. A null queue (an excerpt was added,
 * so the next open rebuilds) stays null: the rebuild already skips what was shown today.
 */
function resolveQueue(
  local: DailyQueue | null,
  server: DailyQueue | null,
): DailyQueue | null {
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
