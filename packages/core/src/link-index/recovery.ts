/**
 * Index corruption detection and recovery (spec KNW-244).
 *
 * A damaged index is detected, quarantined and repaired by rebuilding only the
 * affected pages, so a small corruption never rebuilds a large workspace.
 * Recovery writes index rows only: content is never touched, and a quarantine
 * row is kept for diagnosis but never used to serve a result.
 */
import { rowKey, type IndexRow } from './storage'

export type CorruptionKind = 'unknown-page' | 'duplicate-row' | 'count-mismatch' | 'foreign-key'

export interface CorruptionFinding {
  kind: CorruptionKind
  /** The occurrence key when the finding belongs to one row. */
  rowKey: string | null
  /** The page the finding belongs to, for the partial rebuild. */
  pageId: string | null
  detail?: string
}

export interface DetectInput {
  rows: readonly IndexRow[]
  /** Every page id the workspace knows, including trashed and purged pages. */
  knownPageIds: ReadonlySet<string>
  /** Row count the caller expects, or null when it has no count to compare. */
  expectedRows: number | null
  /** False when the storage layer reported a foreign key failure. */
  foreignKeyOk?: boolean
}

/**
 * The four detection cases: a row pointing at a page that never existed, a
 * duplicate row for one occurrence, a count that disagrees with the row table,
 * and a foreign key that fails.
 */
export function detectCorruption(input: DetectInput): CorruptionFinding[] {
  const findings: CorruptionFinding[] = []
  const seen = new Set<string>()
  for (const row of input.rows) {
    if (!input.knownPageIds.has(row.pageId)) {
      findings.push({ kind: 'unknown-page', rowKey: rowKey(row), pageId: row.pageId })
    }
    const key = rowKey(row)
    if (seen.has(key)) {
      findings.push({ kind: 'duplicate-row', rowKey: key, pageId: row.pageId })
    }
    seen.add(key)
  }
  if (input.expectedRows !== null && input.expectedRows !== input.rows.length) {
    findings.push({
      kind: 'count-mismatch',
      rowKey: null,
      pageId: null,
      detail: `expected ${input.expectedRows}, found ${input.rows.length}`,
    })
  }
  if (input.foreignKeyOk === false) {
    findings.push({ kind: 'foreign-key', rowKey: null, pageId: null })
  }
  return findings
}

/** Quarantine rows are kept this long for diagnosis. */
export const QUARANTINE_DAYS = 30

export interface QuarantineRow {
  id: string
  workspaceId: string
  /** The offending row, serialised, so it can be read after the fact. */
  row: string
  reason: CorruptionKind
  quarantinedAt: number
}

/** Move the offending rows out of the live index into quarantine. */
export function quarantineRows(
  findings: readonly CorruptionFinding[],
  rows: readonly IndexRow[],
  at: number,
  idFor: (key: string) => string,
): QuarantineRow[] {
  const byKey = new Map(rows.map((row) => [rowKey(row), row]))
  return findings
    .filter((finding) => finding.rowKey !== null)
    .map((finding) => {
      const key = finding.rowKey!
      const row = byKey.get(key)
      return {
        id: idFor(key),
        workspaceId: row?.workspaceId ?? '',
        row: JSON.stringify(row ?? null),
        reason: finding.kind,
        quarantinedAt: at,
      }
    })
}

/** True once a quarantine row is past its 30 days. */
export function quarantineExpired(row: QuarantineRow, now: number): boolean {
  return now - row.quarantinedAt > QUARANTINE_DAYS * 24 * 60 * 60 * 1000
}

/** A quarantine row is evidence only; it never serves a result. */
export function quarantineServesResults(): false {
  return false
}

/** Pages a repair has to rebuild, in the order the findings named them. */
export function affectedPages(findings: readonly CorruptionFinding[]): string[] {
  const pages: string[] = []
  for (const finding of findings) {
    if (finding.pageId && !pages.includes(finding.pageId)) pages.push(finding.pageId)
  }
  return pages
}

export interface RepairPlan {
  pages: string[]
  full: boolean
  key: string
  params: { pages: number }
}

/**
 * Rebuild only the affected pages. A finding that names no page, such as a
 * count mismatch or a failed foreign key, needs a full rebuild because the
 * damage is not localised.
 */
export function planRepair(
  findings: readonly CorruptionFinding[],
  options: { forceFull?: boolean } = {},
): RepairPlan {
  const pages = affectedPages(findings)
  const full = options.forceFull === true || pages.length === 0
  return {
    pages,
    full,
    key: full ? 'index.repair.full' : 'index.repair.partial',
    params: { pages: pages.length },
  }
}

/** The line a panel shows after a repair: it recovered, and how many pages. */
export function recoveryNote(plan: RepairPlan): { key: string; params: { pages: number } } {
  return { key: 'index.recovery.recovered', params: { pages: plan.pages.length } }
}

/** Recovery never writes content, and the diagnostics page says so. */
export function contentNote(): { key: string } {
  return { key: 'index.recovery.content-untouched' }
}

/** Compare body hashes before and after a repair; they must be equal. */
export function contentUnchanged(
  before: ReadonlyMap<string, string>,
  after: ReadonlyMap<string, string>,
): boolean {
  if (before.size !== after.size) return false
  for (const [pageId, hash] of before) {
    if (after.get(pageId) !== hash) return false
  }
  return true
}

/** Three corruptions in this window stop automatic rebuilds. */
export const REPEAT_WINDOW_MS = 24 * 60 * 60 * 1000

/** How many corruptions in the window are too many. */
export const REPEAT_LIMIT = 3

/** True when corruption keeps coming back, which means a real bug, not bad luck. */
export function stopsAutoRebuild(timestamps: readonly number[], now: number): boolean {
  const recent = timestamps.filter((at) => now - at <= REPEAT_WINDOW_MS)
  return recent.length >= REPEAT_LIMIT
}

export type CorruptionDecision =
  { action: 'auto-rebuild' } | { action: 'manual'; key: string; params: { count: number } }

/** Auto repair, or a manual rebuild request with the diagnostics attached. */
export function corruptionDecision(timestamps: readonly number[], now: number): CorruptionDecision {
  const recent = timestamps.filter((at) => now - at <= REPEAT_WINDOW_MS)
  if (stopsAutoRebuild(timestamps, now)) {
    return { action: 'manual', key: 'index.corruption.manual', params: { count: recent.length } }
  }
  return { action: 'auto-rebuild' }
}

/** One plain line in the affected panel: retry and a diagnostics link, no stack trace. */
export function corruptionLine(): {
  key: string
  retry: true
  diagnosticsLink: true
} {
  return { key: 'index.corruption.line', retry: true, diagnosticsLink: true }
}
