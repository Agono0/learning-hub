/**
 * Acting on several inbox captures at once (spec 17.14, ITG-006).
 *
 * Triaging one capture at a time is fine for three and miserable for thirty, which is what a day of
 * clipping produces. The two actions worth batching are the two that change nothing a person cannot get
 * back: discard (restorable from the Discarded tab) and defer (it comes back on its own day). Accepting
 * is deliberately NOT batchable: it needs a destination, and a batch that quietly sends thirty captures
 * to one deck is the kind of convenience that costs an afternoon to undo.
 *
 * This module decides what a batch is allowed to be, so the route and the page cannot disagree about it:
 *
 *  - an empty selection is refused rather than treated as "everything";
 *  - ids are deduplicated, because a double tap must not discard the same capture twice;
 *  - the cap is 100 per request, and going over it is refused with a code, never silently trimmed, so a
 *    page can say "that is more than 100" instead of doing half a job;
 *  - a deferral needs a real date, because "later" is not a state the inbox can honour.
 */

/** The most captures one batch may touch (ITG-006). */
export const MAX_BULK_ITEMS = 100

/** The actions a batch may take. Accept is absent on purpose: see the module comment. */
export type BulkAction = 'discard' | 'defer'

export type BulkRefusal = 'empty' | 'too-many' | 'invalid-id' | 'missing-date' | 'unknown-action'

export interface BulkPlan {
  action: BulkAction
  /** The ids to act on, in the order given, deduplicated. */
  ids: number[]
  /** The date a deferral lands on, as YYYY-MM-DD; absent for discard. */
  date?: string
}

export type BulkPlanResult = { ok: true; plan: BulkPlan } | { ok: false; error: BulkRefusal }

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export interface BulkPlanInput {
  ids: readonly number[]
  action: string
  /** The date for a deferral, already resolved by the caller to the user's own calendar. */
  date?: string
  max?: number
}

/** Turn a request into a batch the inbox may run, or refuse it with a reason. */
export function planBulkTriage(input: BulkPlanInput): BulkPlanResult {
  const action = input.action
  if (action !== 'discard' && action !== 'defer') return { ok: false, error: 'unknown-action' }
  if (input.ids.length === 0) return { ok: false, error: 'empty' }
  if (input.ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    return { ok: false, error: 'invalid-id' }
  }
  const ids = [...new Set(input.ids)]
  const max = input.max ?? MAX_BULK_ITEMS
  if (ids.length > max) return { ok: false, error: 'too-many' }
  if (action === 'defer') {
    if (!input.date || !DATE_RE.test(input.date)) return { ok: false, error: 'missing-date' }
    return { ok: true, plan: { action, ids, date: input.date } }
  }
  return { ok: true, plan: { action, ids } }
}

/** What the page says after a batch, using the number the server actually applied. */
export function bulkSummary(action: BulkAction, applied: number, failed = 0): string {
  const verb = action === 'discard' ? 'discarded' : 'deferred'
  const base = `${applied} ${applied === 1 ? 'capture' : 'captures'} ${verb}`
  return failed > 0 ? `${base}, ${failed} could not be ${verb}` : base
}
