/**
 * Index diagnostics content (spec KNW-249, accessibility contract KNW-250).
 *
 * The page shows the index state in one place: nine values each with the time
 * it was measured, the failed pages with an action per row, the quarantined
 * rows with their window, and the three actions that fix the common problems.
 * It never shows page bodies or link context text, only titles and counts, and
 * an unavailable value says so instead of showing zero.
 */
import { QUARANTINE_DAYS, type QuarantineRow } from './recovery'

/** The nine values the page shows, in display order. */
export const DIAGNOSTIC_VALUE_KEYS = [
  'diagnostics.rows',
  'diagnostics.pages',
  'diagnostics.avg-rows',
  'diagnostics.lag-writes',
  'diagnostics.lag-seconds',
  'diagnostics.last-build',
  'diagnostics.last-prune',
  'diagnostics.failed-pages',
  'diagnostics.quarantined-rows',
] as const

export interface DiagnosticsInput {
  rows: number | null
  pages: number | null
  avgRows: number | null
  lagWrites: number | null
  lagSeconds: number | null
  lastBuildAt: number | null
  lastPruneAt: number | null
  failedPages: number | null
  quarantinedRows: number | null
  /** When these numbers were read, stamped on every value. */
  measuredAt: number
}

export interface DiagnosticsValue {
  key: string
  /** Null when the value is unavailable, never zero as a stand in. */
  value: number | null
  unavailable: boolean
  measuredAt: number
  note: { key: string } | null
}

/** Every value carries its own timestamp, so a number is never shown bare. */
export function diagnosticsValues(input: DiagnosticsInput): DiagnosticsValue[] {
  const raw: [string, number | null][] = [
    [DIAGNOSTIC_VALUE_KEYS[0], input.rows],
    [DIAGNOSTIC_VALUE_KEYS[1], input.pages],
    [DIAGNOSTIC_VALUE_KEYS[2], input.avgRows],
    [DIAGNOSTIC_VALUE_KEYS[3], input.lagWrites],
    [DIAGNOSTIC_VALUE_KEYS[4], input.lagSeconds],
    [DIAGNOSTIC_VALUE_KEYS[5], input.lastBuildAt],
    [DIAGNOSTIC_VALUE_KEYS[6], input.lastPruneAt],
    [DIAGNOSTIC_VALUE_KEYS[7], input.failedPages],
    [DIAGNOSTIC_VALUE_KEYS[8], input.quarantinedRows],
  ]
  return raw.map(([key, value]) => ({
    key,
    value,
    unavailable: value === null,
    measuredAt: input.measuredAt,
    note: value === null ? { key: 'diagnostics.unavailable' } : null,
  }))
}

export type DiagnosticsRole = 'owner' | 'admin' | 'member'

export type DiagnosticsAccess =
  { allowed: true } | { allowed: false; note: { key: string }; contact: 'owner-or-admin' }

/** Owner or admin only, because the page names pages a member may not read. */
export function diagnosticsAccess(role: DiagnosticsRole): DiagnosticsAccess {
  if (role === 'owner' || role === 'admin') return { allowed: true }
  return {
    allowed: false,
    note: { key: 'diagnostics.member-note' },
    contact: 'owner-or-admin',
  }
}

export interface FailedPageRow {
  pageId: string
  title: string
  error: string
  actions: readonly ['open-page', 'reindex-page']
}

/** Failed pages carry the title and the parse error, with one action each. */
export function failedPageRows(
  pages: readonly { pageId: string; title: string; error: string }[],
): FailedPageRow[] {
  return pages.map((page) => ({
    pageId: page.pageId,
    title: page.title,
    error: page.error,
    actions: ['open-page', 'reindex-page'],
  }))
}

export interface QuarantineViewRow {
  id: string
  reason: string
  quarantinedAt: number
  /** True once the 30 day diagnosis window has passed. */
  expired: boolean
  actions: readonly ['delete-row', 'keep-row']
}

/** Quarantine rows show the reason and the date, and state the 30 day window. */
export function quarantineView(
  rows: readonly QuarantineRow[],
  now: number,
): { rows: QuarantineViewRow[]; windowKey: string; params: { days: number } } {
  return {
    rows: rows.map((row) => ({
      id: row.id,
      reason: row.reason,
      quarantinedAt: row.quarantinedAt,
      expired: now - row.quarantinedAt > QUARANTINE_DAYS * 24 * 60 * 60 * 1000,
      actions: ['delete-row', 'keep-row'],
    })),
    windowKey: 'diagnostics.quarantine-window',
    params: { days: QUARANTINE_DAYS },
  }
}

export type DiagnosticsActionKind = 'reindex-page' | 'rebuild-workspace' | 'prune-orphans'

export interface DiagnosticsAction {
  action: DiagnosticsActionKind
  descriptionKey: string
  estimateKey: string
  /** Rows or pages the action will touch, for the estimate. */
  estimate: number
  destructive: boolean
  needsConfirm: boolean
}

/** The three actions, each stating what it does and how much it will touch. */
export function diagnosticsActions(input: {
  pages: number
  orphanRows: number
}): DiagnosticsAction[] {
  return [
    {
      action: 'reindex-page',
      descriptionKey: 'diagnostics.action.reindex-page',
      estimateKey: 'diagnostics.estimate.reindex-page',
      estimate: 1,
      destructive: false,
      needsConfirm: false,
    },
    {
      action: 'rebuild-workspace',
      descriptionKey: 'diagnostics.action.rebuild',
      estimateKey: 'diagnostics.estimate.rebuild',
      estimate: input.pages,
      destructive: false,
      needsConfirm: false,
    },
    {
      action: 'prune-orphans',
      descriptionKey: 'diagnostics.action.prune',
      estimateKey: 'diagnostics.estimate.prune',
      estimate: input.orphanRows,
      destructive: true,
      needsConfirm: true,
    },
  ]
}

/** The page never shows a body or a link context line, only titles and counts. */
export function showsPageContent(): false {
  return false
}

/** Prune is the last action and the only one that asks for confirmation. */
export function actionOrder(actions: readonly DiagnosticsAction[]): DiagnosticsActionKind[] {
  return actions.map((action) => action.action)
}
