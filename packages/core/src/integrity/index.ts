/**
 * Data integrity checks (spec 22/09 REL-1001 … REL-1007).
 *
 * The checks read rows and report what does not add up: a child pointing at a
 * parent that is gone, two rows that should have been one, a count that
 * disagrees with the rows behind it. Nothing here writes. A repair is planned
 * as a list of ids with a record and a cap, and the caller applies it inside a
 * transaction it owns.
 *
 * The policy is part of the module, not a comment in a wiki: a check never
 * deletes, never repairs without a record, never runs unbounded, and never
 * treats "no rows" as proof that the data is right.
 */

export * from './note-card-links'
export * from './orphan-blobs'

export interface OrphanFinding {
  readonly kind: 'orphan'
  readonly table: string
  readonly column: string
  /** The rows whose reference points at nothing. */
  readonly ids: readonly string[]
}

export interface DuplicateFinding {
  readonly kind: 'duplicate'
  readonly table: string
  /** The key that repeats. */
  readonly key: string
  readonly ids: readonly string[]
}

export interface CountFinding {
  readonly kind: 'count'
  readonly name: string
  readonly stated: number
  readonly actual: number
}

export type IntegrityFinding = OrphanFinding | DuplicateFinding | CountFinding

/** The largest id list a single finding reports, so a report stays readable. */
export const MAX_FINDING_IDS = 50

/**
 * Rows whose `column` names no parent. `parentIds` is the set of parents that
 * exist; a row with a null or empty reference is not an orphan, it is simply
 * unlinked, and that is a different question.
 */
export function findOrphans(
  table: string,
  column: string,
  rows: readonly { id: string; ref: string | null | undefined }[],
  parentIds: ReadonlySet<string>,
): OrphanFinding[] {
  const orphans = rows
    .filter((row) => row.ref !== null && row.ref !== undefined && row.ref !== '')
    .filter((row) => !parentIds.has(row.ref as string))
    .map((row) => row.id)
    .sort()
  if (orphans.length === 0) return []
  return [{ kind: 'orphan', table, column, ids: orphans.slice(0, MAX_FINDING_IDS) }]
}

/**
 * Rows that repeat a key. The first row of each group is kept and the rest are
 * reported, because a repair needs to know which one survives.
 */
export function findDuplicates(
  table: string,
  rows: readonly { id: string; key: string }[],
): DuplicateFinding[] {
  const groups = new Map<string, string[]>()
  for (const row of rows) {
    const ids = groups.get(row.key) ?? []
    ids.push(row.id)
    groups.set(row.key, ids)
  }
  const findings: DuplicateFinding[] = []
  for (const [key, ids] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (ids.length < 2) continue
    findings.push({ kind: 'duplicate', table, key, ids: ids.slice(1, MAX_FINDING_IDS + 1) })
  }
  return findings
}

export interface CountClaim {
  /** What the number is called, e.g. `deck.card_count`. */
  readonly name: string
  /** The number stored or shown. */
  readonly stated: number
  /** The number counted from rows. */
  readonly actual: number
}

/** Counts that disagree with the rows behind them. */
export function checkCounts(claims: readonly CountClaim[]): CountFinding[] {
  return claims
    .filter((claim) => claim.stated !== claim.actual)
    .map((claim) => ({
      kind: 'count' as const,
      name: claim.name,
      stated: claim.stated,
      actual: claim.actual,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export type RepairAction =
  | { kind: 'delete-row'; table: string; id: string; reason: string }
  | { kind: 'recount'; name: string; from: number; to: number }

export interface RepairPlan {
  readonly actions: readonly RepairAction[]
  /** Actions the cap left for a later run. */
  readonly deferred: number
  /** One line per action, for the record a person reads. */
  readonly record: readonly string[]
}

/**
 * Plan a repair (REL-1004). Every action carries a reason, the plan is capped,
 * and the cap is stated: a repair that runs for an hour is a second incident.
 */
export function planRepair(findings: readonly IntegrityFinding[], limit = 200): RepairPlan {
  const actions: RepairAction[] = []
  for (const finding of findings) {
    if (finding.kind === 'orphan') {
      for (const id of finding.ids) {
        actions.push({
          kind: 'delete-row',
          table: finding.table,
          id,
          reason: `${finding.table}.${finding.column} points at a row that does not exist`,
        })
      }
    } else if (finding.kind === 'duplicate') {
      for (const id of finding.ids) {
        actions.push({
          kind: 'delete-row',
          table: finding.table,
          id,
          reason: `${finding.table} repeats the key ${finding.key}`,
        })
      }
    } else {
      actions.push({
        kind: 'recount',
        name: finding.name,
        from: finding.stated,
        to: finding.actual,
      })
    }
  }
  const cap = Math.max(0, Math.floor(limit))
  return {
    actions: actions.slice(0, cap),
    deferred: Math.max(0, actions.length - cap),
    record: actions
      .slice(0, cap)
      .map((action) =>
        action.kind === 'delete-row'
          ? `delete ${action.table}#${action.id}: ${action.reason}`
          : `recount ${action.name}: ${action.from} -> ${action.to}`,
      ),
  }
}

export type IntegritySeverity = 'error' | 'warning'

export interface IntegrityReportRow {
  readonly severity: IntegritySeverity
  readonly summary: string
}

export interface IntegrityReport {
  readonly rows: readonly IntegrityReportRow[]
  readonly errors: number
  readonly warnings: number
  /** True when nothing was checked, which is not the same as clean. */
  readonly unchecked: boolean
}

/**
 * The report a person reads (REL-1006). An orphan and a duplicate are errors
 * because data is wrong; a count disagreement is a warning because the rows may
 * be right and the number stale. Nothing checked is reported as unchecked, not
 * as clean.
 */
export function buildIntegrityReport(
  findings: readonly IntegrityFinding[],
  checksRun: number,
): IntegrityReport {
  const rows: IntegrityReportRow[] = findings.map((finding) => {
    if (finding.kind === 'orphan') {
      return {
        severity: 'error',
        summary: `${finding.ids.length} row(s) in ${finding.table} point at a missing ${finding.column}: ${finding.ids.slice(0, 5).join(', ')}`,
      }
    }
    if (finding.kind === 'duplicate') {
      return {
        severity: 'error',
        summary: `${finding.ids.length} duplicate row(s) in ${finding.table} for key ${finding.key}: ${finding.ids.slice(0, 5).join(', ')}`,
      }
    }
    return {
      severity: 'warning',
      summary: `${finding.name} says ${finding.stated}, the rows say ${finding.actual}`,
    }
  })
  return {
    rows,
    errors: rows.filter((row) => row.severity === 'error').length,
    warnings: rows.filter((row) => row.severity === 'warning').length,
    unchecked: checksRun === 0,
  }
}

/** What every check must never do (REL-1007). */
export const INTEGRITY_POLICY = {
  readOnly: true,
  repairsNeedARecord: true,
  maxActionsPerRun: 200,
  /** A check that returned nothing says nothing: an empty result is not a pass. */
  emptyResultIsNotAPass: true,
  neverDeletesOutsideATransaction: true,
} as const
export * from './data-integrity'
