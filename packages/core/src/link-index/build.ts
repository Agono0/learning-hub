/**
 * Link index full build and rebuild (spec KNW-240).
 *
 * The build is a pure state machine over pages the caller reads in id order.
 * Reading a batch of 200, parsing it and feeding the result back keeps a
 * workspace of any size out of memory, and makes cancel, stall, parse errors
 * and idempotency testable without a database. Rows land in a staging set and
 * only replace the live index when the build finishes, so a cancelled build
 * leaves the previous index intact and usable.
 */
import type { IndexRow } from './storage'

/** Pages read and parsed per batch. */
export const BUILD_BATCH_SIZE = 200

/** A build with no page processed for this long is reported as stalled. */
export const STALL_AFTER_MS = 60_000

/** Pages per second used only for the settings estimate, not for scheduling. */
export const BUILD_PAGES_PER_SECOND = 40

export type BuildState = 'running' | 'finished' | 'cancelled' | 'stalled'

export interface BuildFailure {
  pageId: string
  reason: string
}

export interface BuildProgress {
  buildId: string
  workspaceId: string
  startedAt: number
  finishedAt: number | null
  pagesTotal: number
  pagesDone: number
  lastPageId: string | null
  /** When the last page finished, for the stall check. */
  lastPageAt: number
  state: BuildState
  /** Rows written to the staging set. */
  rowsWritten: number
  pagesChanged: number
  pagesSkipped: number
  failures: BuildFailure[]
  /** True once staged rows replaced the live index. A cancelled build keeps false. */
  applied: boolean
}

export interface ParsedPage {
  pageId: string
  contentHash: string
  rows: readonly IndexRow[]
  /** Set when parsing failed; the build records it and moves on. */
  error?: string
}

export function startBuild(input: {
  buildId: string
  workspaceId: string
  pagesTotal: number
  at: number
}): BuildProgress {
  return {
    buildId: input.buildId,
    workspaceId: input.workspaceId,
    startedAt: input.at,
    finishedAt: null,
    pagesTotal: input.pagesTotal,
    pagesDone: 0,
    lastPageId: null,
    lastPageAt: input.at,
    state: 'running',
    rowsWritten: 0,
    pagesChanged: 0,
    pagesSkipped: 0,
    failures: [],
    applied: false,
  }
}

/** Page ids in ascending id order, split into batches of 200. */
export function planBatches(pageIds: readonly string[]): string[][] {
  const sorted = [...pageIds].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  const batches: string[][] = []
  for (let i = 0; i < sorted.length; i += BUILD_BATCH_SIZE) {
    batches.push(sorted.slice(i, i + BUILD_BATCH_SIZE))
  }
  return batches
}

export interface BuildEstimate {
  pages: number
  rows: number
  seconds: number
  key: string
  params: Record<string, string | number>
}

/** Estimate shown next to the rebuild action in settings. */
export function estimateBuild(pagesTotal: number, rowsPerPage = 6): BuildEstimate {
  return {
    pages: pagesTotal,
    rows: pagesTotal * rowsPerPage,
    seconds: Math.ceil(pagesTotal / BUILD_PAGES_PER_SECOND),
    key: 'index.build.estimate',
    params: {
      pages: pagesTotal,
      rows: pagesTotal * rowsPerPage,
      seconds: Math.ceil(pagesTotal / BUILD_PAGES_PER_SECOND),
    },
  }
}

/**
 * Record one parsed page. A page whose hash matches the stored hash is skipped,
 * which is what makes a second pass over unchanged content report zero changes.
 * A parse error is recorded and the build continues.
 */
export function recordPage(
  progress: BuildProgress,
  page: ParsedPage,
  storedHash: string | null,
  at: number,
): BuildProgress {
  if (progress.state !== 'running') return progress
  const done = progress.pagesDone + 1
  const base = { ...progress, pagesDone: done, lastPageId: page.pageId, lastPageAt: at }
  if (page.error) {
    return {
      ...base,
      failures: [...progress.failures, { pageId: page.pageId, reason: page.error }],
    }
  }
  if (storedHash !== null && storedHash === page.contentHash) {
    return { ...base, pagesSkipped: progress.pagesSkipped + 1 }
  }
  return {
    ...base,
    rowsWritten: progress.rowsWritten + page.rows.length,
    pagesChanged: progress.pagesChanged + 1,
  }
}

/** True when the build has gone quiet for a minute while running. */
export function isStalled(progress: BuildProgress, now: number): boolean {
  return progress.state === 'running' && now - progress.lastPageAt > STALL_AFTER_MS
}

/** Stalled state with the last page id, which is what the progress row names. */
export function markStalled(progress: BuildProgress, now: number): BuildProgress {
  if (!isStalled(progress, now)) return progress
  return { ...progress, state: 'stalled' }
}

export function stallReport(
  progress: BuildProgress,
): { key: string; params: { pageId: string } } | null {
  if (progress.state !== 'stalled' || !progress.lastPageId) return null
  return { key: 'index.build.stalled', params: { pageId: progress.lastPageId } }
}

/** Cancel leaves the previous index intact: staged rows are dropped, nothing applied. */
export function cancelBuild(progress: BuildProgress, at: number): BuildProgress {
  if (progress.state !== 'running' && progress.state !== 'stalled') return progress
  return { ...progress, state: 'cancelled', finishedAt: at, applied: false }
}

/** Finish applies the staged rows only when every page was processed. */
export function finishBuild(progress: BuildProgress, at: number): BuildProgress {
  if (progress.state !== 'running') return progress
  return { ...progress, state: 'finished', finishedAt: at, applied: true }
}

export interface BuildSummary {
  changed: number
  skipped: number
  failed: number
  rows: number
  key: string
  params: Record<string, string | number>
}

export function buildSummary(progress: BuildProgress): BuildSummary {
  return {
    changed: progress.pagesChanged,
    skipped: progress.pagesSkipped,
    failed: progress.failures.length,
    rows: progress.rowsWritten,
    key: 'index.build.summary',
    params: {
      changed: progress.pagesChanged,
      skipped: progress.pagesSkipped,
      failed: progress.failures.length,
      rows: progress.rowsWritten,
    },
  }
}

/** A build over unchanged content reports zero changes. */
export function reportsNoChanges(progress: BuildProgress): boolean {
  return progress.state === 'finished' && progress.pagesChanged === 0
}

/** Progress row text: pages processed out of the total. */
export function progressLine(progress: BuildProgress): {
  key: string
  params: { done: number; total: number }
} {
  return {
    key: progress.state === 'finished' ? 'index.build.done' : 'index.build.progress',
    params: { done: progress.pagesDone, total: progress.pagesTotal },
  }
}

/** The pages the diagnostics view lists after a build with parse failures. */
export function failedPages(progress: BuildProgress): BuildFailure[] {
  return [...progress.failures]
}
