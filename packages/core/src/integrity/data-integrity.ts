/**
 * What can go silently wrong in a learner's own data, and what may be repaired (spec 22.9 REL-1001).
 *
 * A local-first app keeps its own bookkeeping: an attachment's bytes, a search index, a vector, a
 * bullet, a wiki link. When the row they describe goes away, nothing tells them, and the leftover
 * either costs disk, shows up in a search it should not, or points at something that is not there.
 * None of it is visible to the person whose data it is, which is why it needs a screen.
 *
 * This module is the pure half: the list of checks, what each one is allowed to do, and the plan a
 * repair follows. The reads and the writes live in `packages/db/src/repos/data-integrity.ts`.
 *
 * Two rules run through every check:
 *
 * 1. A repair removes or rewrites only what it measured, and it re-measures afterwards. A capped run
 *    says how many rows it left, so "fixed" never means "fixed everything" when it did not.
 * 2. A check that cannot see everything refuses to repair. A truncated read is not evidence that
 *    something is unused: it is evidence that the scan did not finish.
 *
 * The checks are not all repairable. A broken attachment embed is a page the learner wrote, and
 * deleting their block to make a report go green is the wrong fix, so that one is reported only.
 */

import type { RepairKind } from './repair'

/** The most rows one repair run acts on, so a repair is a step and not a sweep (REL-1004 rule 2). */
export const DATA_INTEGRITY_LIMIT = 200

export type IntegrityCheckId =
  | 'orphan-bytes'
  | 'broken-embed'
  | 'stale-search-rows'
  | 'orphan-embeddings'
  | 'orphan-bullets'
  | 'dangling-note-links'
  | 'broken-relation-cell'
  | 'stale-link-index'

/** A repair deletes or rewrites rows; a report says what is wrong and leaves it alone. */
export type IntegrityCheckMode = 'repair' | 'report'

export interface IntegrityCheckDefinition {
  readonly id: IntegrityCheckId
  readonly mode: IntegrityCheckMode
  /** The table a repair writes, for the reader of a log line. Absent on a report-only check. */
  readonly repairs?: string
  /**
   * The repair kind a finding takes (#4859). One action per kind, in code and not in a payload
   * (REL-1004 rule 1), so this is the only place a caller can learn which action a check runs:
   * `planRepair` refuses a kind it does not know, and a report-only check has none.
   */
  readonly repairKind?: RepairKind
}

/** The checks this screen runs, in the order it shows them: what costs disk first. */
export const INTEGRITY_CHECKS: readonly IntegrityCheckDefinition[] = [
  { id: 'orphan-bytes', mode: 'repair', repairs: 'workspace_file_blobs', repairKind: 'orphan' },
  { id: 'broken-embed', mode: 'report' },
  {
    id: 'stale-search-rows',
    mode: 'repair',
    repairs: 'page_search_index',
    repairKind: 'count-mismatch',
  },
  { id: 'orphan-embeddings', mode: 'repair', repairs: 'embeddings', repairKind: 'orphan' },
  { id: 'orphan-bullets', mode: 'repair', repairs: 'note_bullets', repairKind: 'orphan' },
  { id: 'dangling-note-links', mode: 'repair', repairs: 'note_links', repairKind: 'orphan' },
  // Reported only, and not because it cannot be fixed: the repair is `repairStoredRelation` from the
  // database relation lane, which points a broken target at a live row or drops it while keeping the
  // other targets in order, and writes through the same cell path the grid uses. This screen counts
  // them and names the ids that call takes; it writes no relation cell.
  { id: 'broken-relation-cell', mode: 'report' },
  // Reported only. A stale index row is not deleted from here: the repair is `rebuildLinkIndex` in the
  // link-index lane, which re-parses a page and replaces that page's rows together, so a row this
  // check calls stale and a row a rebuild would drop cannot disagree. This screen counts them (#4859).
  { id: 'stale-link-index', mode: 'report' },
]

export function integrityCheckDefinition(id: IntegrityCheckId): IntegrityCheckDefinition {
  const found = INTEGRITY_CHECKS.find((check) => check.id === id)
  if (!found) throw new Error(`unknown integrity check: ${id}`)
  return found
}

/**
 * The repair kind a check's finding takes, or a throw when the check is report-only.
 *
 * Throwing rather than returning undefined is deliberate: a caller that reaches here with a
 * report-only id is about to write rows the screen promised not to write, and the route refuses
 * that id before this runs. A silent `undefined` would let the next caller invent a kind.
 */
export function integrityRepairKind(id: IntegrityCheckId): RepairKind {
  const found = integrityCheckDefinition(id)
  if (!found.repairKind) throw new Error(`check ${id} is report-only and has no repair kind`)
  return found.repairKind
}

/** Why rows fell into a check, counted. A check can have more than one reason. */
export interface IntegrityReasonCount {
  readonly reason: string
  readonly count: number
}

export interface IntegrityCheckFinding {
  readonly id: IntegrityCheckId
  /** Every row the check found, whether or not the repair can reach it in one run. */
  readonly count: number
  /** Bytes a repair would give back, on the checks that measure them. */
  readonly bytes?: number
  /** Up to {@link DATA_INTEGRITY_LIMIT} ids the repair acts on, largest or oldest first. */
  readonly ids: readonly string[]
  readonly reasons: readonly IntegrityReasonCount[]
}

export interface DataIntegrityReport {
  readonly checks: readonly IntegrityCheckFinding[]
  /** True when a read hit its row cap, so a check that depends on it cannot be trusted to repair. */
  readonly scanIncomplete: boolean
}

export const EMPTY_INTEGRITY_REPORT: DataIntegrityReport = { checks: [], scanIncomplete: false }

export function integrityCheck(
  report: DataIntegrityReport,
  id: IntegrityCheckId,
): IntegrityCheckFinding | undefined {
  return report.checks.find((check) => check.id === id)
}

export interface IntegritySummary {
  /** Rows across every check. */
  readonly problems: number
  /** Rows a repair can act on, which is what a person can expect a fix to clear. */
  readonly repairable: number
  /** Rows that are reported and never repaired. */
  readonly reported: number
  /** Bytes a repair would give back. */
  readonly bytes: number
  /** How many checks found something. */
  readonly failing: number
  readonly scanIncomplete: boolean
}

export function summarizeIntegrity(report: DataIntegrityReport): IntegritySummary {
  let problems = 0
  let repairable = 0
  let reported = 0
  let bytes = 0
  let failing = 0
  for (const check of report.checks) {
    problems += check.count
    if (check.count > 0) failing += 1
    bytes += check.bytes ?? 0
    if (integrityCheckDefinition(check.id).mode === 'repair') repairable += check.count
    else reported += check.count
  }
  return { problems, repairable, reported, bytes, failing, scanIncomplete: report.scanIncomplete }
}

export interface IntegrityRepairPlan {
  readonly check: IntegrityCheckId
  /** The ids one run acts on, capped. */
  readonly ids: readonly string[]
  /** Rows the cap left for a later run, counted from everything the check found. */
  readonly deferred: number
  /** Set when nothing is planned, and why. */
  readonly refused: 'scan-incomplete' | 'report-only' | null
}

/**
 * Plan one check's repair. A report-only check and a truncated scan both plan nothing and say which
 * it was, because "nothing to do" and "not allowed to do it" are different answers.
 */
export function planIntegrityRepair(
  report: DataIntegrityReport,
  id: IntegrityCheckId,
  limit: number = DATA_INTEGRITY_LIMIT,
): IntegrityRepairPlan {
  const refusedFor = (reason: 'scan-incomplete' | 'report-only'): IntegrityRepairPlan => ({
    check: id,
    ids: [],
    deferred: 0,
    refused: reason,
  })
  if (integrityCheckDefinition(id).mode === 'report') return refusedFor('report-only')
  if (report.scanIncomplete && id === 'orphan-bytes') return refusedFor('scan-incomplete')
  const finding = integrityCheck(report, id)
  if (!finding) return { check: id, ids: [], deferred: 0, refused: null }
  const cap = Math.max(0, Math.floor(limit))
  const ids = finding.ids.slice(0, cap)
  return {
    check: id,
    ids,
    deferred: Math.max(0, finding.count - ids.length),
    refused: null,
  }
}

/** One line per planned row, ids and sizes only, never content: a repair has to be auditable. */
export function describeIntegrityRepair(plan: IntegrityRepairPlan): string[] {
  if (plan.refused === 'report-only') return [`${plan.check}: reported only, nothing is repaired`]
  if (plan.refused === 'scan-incomplete') return [`${plan.check}: refused, the scan was truncated`]
  const lines = plan.ids.map((id) => `${plan.check}: repair ${id}`)
  if (plan.deferred > 0) lines.push(`${plan.check}: ${plan.deferred} left for a later run`)
  return lines
}
