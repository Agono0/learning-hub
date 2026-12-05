/**
 * Over-limit state (DGL-001 and DGL-003, spec 15.15): what a workspace looks
 * like when its plan shrinks below what it already uses, and how the state
 * clears.
 *
 * The state is COMPUTED PER REQUEST from the same typed limit table the
 * refusals use (rule 1) and is never stored; only the enter/clear events are
 * recorded (DGL-003 rule 5). That is what keeps a screen and a refusal from
 * ever disagreeing about whether the workspace is over.
 *
 * Semantics while over (DGL-001):
 * - The state is PER AREA, not per workspace (rule 8): over on storage does
 *   not stop member creation, over on seats does not stop content.
 * - Read-only means reads, search, export and deletion keep working; creation
 *   and growth stop (rule 2). An edit that does not grow the counted thing is
 *   allowed; a bulk edit that would grow it refuses as a whole (rule 5).
 * - Already-published items keep working; new public items stop (rule 6).
 * - Nothing is deleted to fit a smaller plan, ever (rule 3), and retention
 *   keeps running on its own schedule while over (rule 4).
 * - Local-first work is unaffected (rule 9): this state only gates the
 *   hosted write that would grow the counted thing.
 */

import type { EntitlementSet } from '../plans/resolve'
import { getLimit } from '../plans/limits'
import { RESOLVE_CACHE_WINDOW_SECONDS } from '../plans/resolve'

/** One area (limit) where usage exceeds the plan's value. */
export interface OverLimitArea {
  limitKey: string
  unit: string
  usage: number
  limit: number
  /** usage - limit, in the area's own unit (DGL-002 rule 1). */
  difference: number
}

/**
 * Compute the areas where current usage exceeds the plan. `usageByLimit`
 * maps a limit key to its current count; missing keys are treated as
 * unmeasured and skipped (a meter with no data is not "over", USE-001
 * rule 5). Unlimited values can never be over.
 */
export function computeOverLimitAreas(
  entitlements: EntitlementSet,
  usageByLimit: Readonly<Record<string, number>>,
): OverLimitArea[] {
  const areas: OverLimitArea[] = []
  for (const [key, usage] of Object.entries(usageByLimit)) {
    const value = entitlements.limits[key]
    // Resolved sets carry Infinity for the unlimited sentinel (ENT-002).
    if (value === undefined || value === Number.POSITIVE_INFINITY) continue
    const limit = value
    if (usage > limit) {
      const def = getLimit(key)
      areas.push({
        limitKey: key,
        unit: def?.unit ?? 'count',
        usage,
        limit,
        difference: usage - limit,
      })
    }
  }
  return areas
}

/** The typed refusal reason the write path carries (DGL-001, API section). */
export const OVER_LIMIT_REASON = 'limit_exceeded' as const

export interface OverLimitWriteDecision {
  allowed: boolean
  reason?: typeof OVER_LIMIT_REASON
  limitKey?: string
  /** The way out, named in the refusal (DGL-001 rule 2). */
  wayOut?: string
}

/**
 * Decide one write against the over-limit state. `grows` is the caller's
 * honest statement of whether this write grows the counted thing: edits that
 * do not grow are allowed (rule 5), deletion is always allowed (DGL-003
 * rule 2), and only the caller knows which it is performing.
 */
export function decideOverLimitWrite(
  area: OverLimitArea | null,
  opts: { grows: boolean; isDelete?: boolean; isExistingPublished?: boolean },
): OverLimitWriteDecision {
  if (!area) return { allowed: true }
  if (opts.isDelete) return { allowed: true }
  if (opts.isExistingPublished) return { allowed: true }
  if (!opts.grows) return { allowed: true }
  return {
    allowed: false,
    reason: OVER_LIMIT_REASON,
    limitKey: area.limitKey,
    wayOut:
      `delete ${area.difference} ${area.unit} to get back under the ${area.limitKey} limit ` +
      `(${area.usage} of ${area.limit}), or move up a plan`,
  }
}

/** One way back under the limit, in the order that suits the user (DGL-003 rule 1). */
export interface WayOut {
  id: 'remove' | 'export-then-delete' | 'upgrade'
  /** One plain sentence; translated at render time. */
  sentence: string
  /** Where it happens; the banner links here. */
  href: string
}

/**
 * The ways out, ordered (DGL-003 rule 1): remove or archive first, then
 * export and delete, then move up a plan. Deletion stays possible while over
 * (rule 2), which is why "remove" leads. Archiving counts as deleting only
 * when the archive is outside the counted area (rule 3); the caller passes
 * `archiveCounts` so the sentence says which it is.
 */
export function waysOut(area: OverLimitArea, opts: { archiveCounts: boolean }): WayOut[] {
  const remove = opts.archiveCounts
    ? `Delete or archive ${area.difference} ${area.unit}; archiving counts toward the limit here.`
    : `Delete ${area.difference} ${area.unit}; archiving does not free space in this area.`
  return [
    { id: 'remove', sentence: remove, href: '/usage' },
    {
      id: 'export-then-delete',
      sentence: 'Export the area, then delete what you no longer need.',
      href: '/api/notes/export',
    },
    {
      id: 'upgrade',
      sentence: 'Move up a plan with a higher limit.',
      href: '/plans',
    },
  ]
}

/**
 * The stated clearing window (DGL-003 rule 4): the same cache window the
 * plan change uses, so a user who deleted enough is not left staring at a
 * stale refusal, and the banner can say how long.
 */
export const OVER_LIMIT_CLEAR_WINDOW_SECONDS = RESOLVE_CACHE_WINDOW_SECONDS

/**
 * Whether the state clears at this reading. An upgrade clears at once
 * (rule 6): the caller passes `planChanged: true` when the entitlement set
 * just moved up. Otherwise the state clears when every area is back under,
 * within the stated window on the read path.
 */
export function overLimitClears(areas: OverLimitArea[], opts: { planChanged: boolean }): boolean {
  if (opts.planChanged) return true
  return areas.length === 0
}

/** The recorded clear event (DGL-003 rule 5): usage at clear time travels with it. */
export interface OverLimitClearEvent {
  workspaceId: string
  clearedAt: string
  usageByLimit: Record<string, number>
}

export function buildClearEvent(
  workspaceId: string,
  usageByLimit: Record<string, number>,
  now: string,
): OverLimitClearEvent {
  if (Number.isNaN(Date.parse(now))) throw new Error('clear event needs a valid clock')
  return { workspaceId, clearedAt: now, usageByLimit: { ...usageByLimit } }
}
