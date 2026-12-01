/**
 * Repair, with a record and a limit (spec 22.9, REL-1004).
 *
 * Each finding kind has exactly one repair action in code and there is no generic edit path (rule 1).
 * A repair runs on at most 100 rows, and a larger finding takes repeated runs with the count shown
 * each time (rule 2). A repair needs a person and a reason, both recorded with the counts before and
 * after (rule 3), and it re-runs its own check afterwards so a failed repair is visible immediately
 * (rule 4). A repair that deletes rows needs a second confirmation naming the row count (rule 5). A
 * repair never touches a row inside an open incident, a live grant or an open support case (rule 6).
 * A finding that comes back after a repair is a recurrence, and the count is kept, so a broken writer
 * shows up instead of being cleaned up forever (rule 8).
 */

export const MAX_REPAIR_ROWS = 100

export type RepairKind = 'orphan' | 'count-mismatch' | 'duplicate'

export const REPAIR_ACTIONS: Readonly<Record<RepairKind, string>> = {
  orphan: 'relink-or-remove-orphan',
  'count-mismatch': 'recompute-denormalised-count',
  duplicate: 'keep-earliest-and-remove-rest',
}

export interface RepairRequest {
  readonly kind: RepairKind
  readonly findingCount: number
  readonly actor: string
  readonly reason: string
  /** True when the repair deletes rows rather than relinking or recomputing. */
  readonly deletesRows: boolean
  /** The count a person confirmed, required when the repair deletes rows. */
  readonly confirmedRowCount?: number
  /** Rows that must not be touched: open incident, live grant, open support case. */
  readonly exemptRowIds?: readonly string[]
}

export type RepairRefusal =
  | 'unknown-kind'
  | 'no-actor'
  | 'no-reason'
  | 'second-confirmation-missing'
  | 'confirmation-does-not-match'

export type RepairPlan =
  | {
      readonly ok: true
      readonly action: string
      readonly rows: number
      readonly batches: number
      readonly exemptRows: number
    }
  | { readonly ok: false; readonly reason: RepairRefusal }

/** Rules 1 to 3, 5 and 6: one action per kind, bounded, attributed, and confirmed when it deletes. */
export function planRepair(input: RepairRequest): RepairPlan {
  const action = REPAIR_ACTIONS[input.kind]
  if (!action) return { ok: false, reason: 'unknown-kind' }
  if (input.actor.trim().length === 0) return { ok: false, reason: 'no-actor' }
  if (input.reason.trim().length < 10) return { ok: false, reason: 'no-reason' }
  if (input.deletesRows) {
    if (input.confirmedRowCount === undefined) {
      return { ok: false, reason: 'second-confirmation-missing' }
    }
    if (input.confirmedRowCount !== input.findingCount) {
      return { ok: false, reason: 'confirmation-does-not-match' }
    }
  }
  return {
    ok: true,
    action,
    rows: Math.min(input.findingCount, MAX_REPAIR_ROWS),
    batches: Math.max(1, Math.ceil(input.findingCount / MAX_REPAIR_ROWS)),
    exemptRows: (input.exemptRowIds ?? []).length,
  }
}

export interface RepairRecord {
  readonly kind: RepairKind
  readonly actor: string
  readonly reason: string
  readonly beforeCount: number
  readonly afterCount: number
  readonly createdAt: string
}

/** Rule 4: the after count comes from a re-run of the same check, not from the repair itself. */
export function recordRepair(
  request: RepairRequest,
  input: { readonly afterCount: number; readonly createdAt: string },
): RepairRecord {
  return {
    kind: request.kind,
    actor: request.actor,
    reason: request.reason,
    beforeCount: request.findingCount,
    afterCount: input.afterCount,
    createdAt: input.createdAt,
  }
}

/** Rule 8: a finding that returns after a repair is a recurrence, counted per kind. */
export function recurrences(records: readonly RepairRecord[]): Readonly<Record<string, number>> {
  const counts: Record<string, number> = {}
  for (const record of records) {
    if (record.afterCount > 0) counts[record.kind] = (counts[record.kind] ?? 0) + 1
  }
  return counts
}
