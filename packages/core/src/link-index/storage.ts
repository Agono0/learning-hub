import type { ResolvedKind } from './resolve'
/**
 * Link index row shape, size budget and pruning (spec KNW-242).
 *
 * One row per link occurrence. The row carries only what resolution and
 * ranking need: no page body and no snippet, so the index cannot double the
 * workspace size. Pruning is a plan, not a query: the caller runs the batches.
 */

/** How a link target was typed. Resolution order is KNW-247's job. */
export type TargetKind = 'page' | 'block' | 'heading' | 'alias' | 'card'

export type LinkType = 'link' | 'embed' | 'mention'

/** One indexed link occurrence. */
export interface IndexRow {
  workspaceId: string
  /** Source page the occurrence sits in. */
  pageId: string
  targetKind: TargetKind
  /** Page, block, heading or alias id the link points at, as typed. */
  targetId: string
  linkType: LinkType
  /** Where in the page: a block id, `title` or `body`. */
  context: string
  /** Text shown for the link, kept for display only. */
  displayText: string
  line: number
  /** Hash of the page body this row was parsed from, for the incremental pass. */
  contentHash: string
  /** Which step resolved this row (KNW-247); null when nothing matched. */
  resolvedKind?: ResolvedKind | null
  /** The text the person typed, kept so a rename needs no re-parse. */
  typedTarget?: string | null
}

/** Field names a stored row has. Anything else, such as a body, is a bug. */
export const INDEX_ROW_FIELDS = [
  'workspaceId',
  'pageId',
  'targetKind',
  'targetId',
  'linkType',
  'context',
  'displayText',
  'line',
  'contentHash',
] as const

/** Proposed budget per page: index rows stay under this many bytes. */
export const SIZE_BUDGET_BYTES_PER_PAGE = 1024

/** Rows deleted per statement, so a prune never locks a large table. */
export const PRUNE_BATCH_SIZE = 1000

/** Stable identity of one occurrence: same page, target and line. */
export function rowKey(row: IndexRow): string {
  return [row.workspaceId, row.pageId, row.targetKind, row.targetId, row.line, row.context].join(
    '|',
  )
}

/** Bytes a row costs, counting the stored strings and the fixed numeric fields. */
export function rowBytes(row: IndexRow): number {
  const text =
    row.workspaceId +
    row.pageId +
    row.targetKind +
    row.targetId +
    row.linkType +
    row.context +
    row.displayText +
    row.contentHash
  return new TextEncoder().encode(text).length + 8
}

/** True when every stored field is a known one, so no body or snippet slipped in. */
export function rowShapeOk(row: IndexRow): boolean {
  const known = new Set<string>(INDEX_ROW_FIELDS)
  return Object.keys(row).every((key) => known.has(key))
}

/**
 * One backlink per source page and target, however many occurrences there are:
 * five links from one page to one target are five rows and one backlink.
 */
export function backlinkCount(rows: readonly IndexRow[]): number {
  const seen = new Set<string>()
  for (const row of rows) seen.add(`${row.pageId}|${row.targetKind}|${row.targetId}`)
  return seen.size
}

export interface SizeReport {
  rows: number
  pages: number
  avgRows: number
  avgBytes: number
  bytes: number
  overBudget: boolean
  key: string
  params: Record<string, string | number>
}

/** Rows, pages, the average per page and whether the budget is exceeded. */
export function sizeReport(rows: readonly IndexRow[], pages: number): SizeReport {
  const bytes = rows.reduce((sum, row) => sum + rowBytes(row), 0)
  const avgRows = pages > 0 ? rows.length / pages : 0
  const avgBytes = pages > 0 ? bytes / pages : 0
  return {
    rows: rows.length,
    pages,
    avgRows,
    avgBytes,
    bytes,
    overBudget: avgBytes > SIZE_BUDGET_BYTES_PER_PAGE,
    key: 'index.size.summary',
    params: { rows: rows.length, pages, avgBytes: Math.round(avgBytes) },
  }
}

/** Where a page stands. Trash keeps its rows so a restore needs no rebuild. */
export type PageStatus = 'active' | 'trashed' | 'purged'

export interface PruneInput {
  rows: readonly IndexRow[]
  pageStatus: (pageId: string) => PageStatus
  buildRunning: boolean
}

export interface PrunePlan {
  prune: string[]
  kept: number
  batches: number
  count: number
  key: string
}

export type PruneResult = PrunePlan | { refused: 'build-running' }

/** Split ids into statement sized batches. */
export function pruneBatches(ids: readonly string[]): string[][] {
  const batches: string[][] = []
  for (let i = 0; i < ids.length; i += PRUNE_BATCH_SIZE) {
    batches.push(ids.slice(i, i + PRUNE_BATCH_SIZE))
  }
  return batches
}

/**
 * Rows to delete: only those whose source page was purged. A trashed page keeps
 * its rows, an unresolved row pointing at a purged target is kept with the
 * deleted title for the repair report, and a prune never runs during a build.
 */
export function planPrune(input: PruneInput): PruneResult {
  if (input.buildRunning) return { refused: 'build-running' }
  const prune: string[] = []
  let kept = 0
  for (const row of input.rows) {
    if (input.pageStatus(row.pageId) === 'purged') prune.push(rowKey(row))
    else kept += 1
  }
  return {
    prune,
    kept,
    batches: pruneBatches(prune).length,
    count: prune.length,
    key: 'index.prune.result',
  }
}

export interface IndexDiagnostics {
  rows: number
  pages: number
  avgRows: number
  avgBytes: number
  lastPruneAt: number | null
  key: string
  params: Record<string, string | number>
}

/** The diagnostics block: growth is visible before it becomes a problem. */
export function diagnostics(
  rows: readonly IndexRow[],
  pages: number,
  lastPruneAt: number | null,
): IndexDiagnostics {
  const size = sizeReport(rows, pages)
  return {
    rows: size.rows,
    pages,
    avgRows: size.avgRows,
    avgBytes: size.avgBytes,
    lastPruneAt,
    key: 'index.diagnostics.summary',
    params: { rows: size.rows, pages, avgRows: Number(size.avgRows.toFixed(2)) },
  }
}
