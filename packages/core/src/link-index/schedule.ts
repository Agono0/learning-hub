/**
 * Index scheduling and priority (spec KNW-248).
 *
 * A person's own edits index first, background backfill waits, and a burst of
 * edits is coalesced instead of starving the app. One job runs per workspace at
 * a time and a second trigger queues, so diagnostics can always explain a CPU
 * spike with the reason a pass ran.
 */

export type JobKind = 'save' | 'backfill' | 'rebuild' | 'repair'

export type JobReason = JobKind

export type JobState = 'queued' | 'running' | 'finished'

export interface IndexJob {
  id: string
  workspaceId: string
  kind: JobKind
  state: JobState
  queuedAt: number
  startedAt: number | null
  finishedAt: number | null
  /** Why this pass ran, for the diagnostics line. */
  reason: JobReason
  pageIds: readonly string[]
}

/** A burst is more than this many saves inside the window. */
export const BURST_LIMIT = 20

/** Window a burst is counted over. */
export const BURST_WINDOW_MS = 10_000

/** A pass over more pages than this waits for the workspace to be idle. */
export const IDLE_REQUIRED_PAGES = 500

/** How long the workspace has to be idle before a large pass starts. */
export const IDLE_REQUIRED_MS = 5 * 60_000

export type PagePriority = 'just-saved' | 'open-tab' | 'recent' | 'background'

export interface PagePriorityInput {
  savedPageId: string | null
  openTabPageIds: ReadonlySet<string>
  changedWithinHour: ReadonlySet<string>
}

/** Priority of one page: just saved, open in a tab, changed this hour, else background. */
export function pagePriority(pageId: string, input: PagePriorityInput): PagePriority {
  if (pageId === input.savedPageId) return 'just-saved'
  if (input.openTabPageIds.has(pageId)) return 'open-tab'
  if (input.changedWithinHour.has(pageId)) return 'recent'
  return 'background'
}

const PRIORITY_ORDER: Record<PagePriority, number> = {
  'just-saved': 0,
  'open-tab': 1,
  recent: 2,
  background: 3,
}

/** Pages ordered by priority, keeping the input order inside one priority. */
export function orderPages(pageIds: readonly string[], input: PagePriorityInput): string[] {
  return pageIds
    .map((pageId, index) => ({ pageId, index, rank: PRIORITY_ORDER[pagePriority(pageId, input)] }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((entry) => entry.pageId)
}

export interface SavePass {
  at: number
  pageIds: string[]
}

/**
 * A burst of more than 20 saves in ten seconds becomes one pass over the
 * affected pages, not 20 passes. Below the limit each save keeps its own pass.
 */
export function planSavePasses(
  saves: readonly { pageId: string; at: number }[],
  options: { windowMs?: number; limit?: number } = {},
): SavePass[] {
  const windowMs = options.windowMs ?? BURST_WINDOW_MS
  const limit = options.limit ?? BURST_LIMIT
  const sorted = [...saves].sort((a, b) => a.at - b.at)
  const passes: SavePass[] = []
  let index = 0
  while (index < sorted.length) {
    const start = sorted[index]!.at
    const group: { pageId: string; at: number }[] = []
    while (index < sorted.length && sorted[index]!.at - start <= windowMs) {
      group.push(sorted[index]!)
      index += 1
    }
    if (group.length > limit) {
      passes.push({ at: start, pageIds: [...new Set(group.map((save) => save.pageId))] })
    } else {
      for (const save of group) passes.push({ at: save.at, pageIds: [save.pageId] })
    }
  }
  return passes
}

/** A backfill waits while a build or a repair is running. */
export function backfillPaused(input: { buildRunning: boolean; repairRunning: boolean }): boolean {
  return input.buildRunning || input.repairRunning
}

export type EnqueueResult =
  | { action: 'started'; job: IndexJob }
  | { action: 'queued'; job: IndexJob }
  | { action: 'duplicate'; job: IndexJob }

/**
 * One job per workspace at a time. A trigger while another job runs queues, and
 * a trigger that matches a queued job for the same workspace and kind merges
 * its pages instead of adding a second job.
 */
export function enqueueJob(input: {
  queue: readonly IndexJob[]
  job: IndexJob
  running: IndexJob | null
}): { queue: IndexJob[]; result: EnqueueResult } {
  const duplicate = input.queue.find(
    (queued) =>
      queued.state === 'queued' &&
      queued.workspaceId === input.job.workspaceId &&
      queued.kind === input.job.kind,
  )
  if (duplicate) {
    const merged: IndexJob = {
      ...duplicate,
      pageIds: [...new Set([...duplicate.pageIds, ...input.job.pageIds])],
    }
    return {
      queue: input.queue.map((queued) => (queued === duplicate ? merged : queued)),
      result: { action: 'duplicate', job: merged },
    }
  }
  const busy =
    input.running !== null &&
    input.running.workspaceId === input.job.workspaceId &&
    input.running.state === 'running'
  if (busy) {
    return { queue: [...input.queue, input.job], result: { action: 'queued', job: input.job } }
  }
  const started: IndexJob = { ...input.job, state: 'running', startedAt: input.job.queuedAt }
  return { queue: [...input.queue, started], result: { action: 'started', job: started } }
}

/** True when a pass is large enough to need an idle workspace. */
export function requiresIdle(pages: number): boolean {
  return pages > IDLE_REQUIRED_PAGES
}

export type StartCheck =
  { start: true } | { start: false; key: string; params: { idleFor: number; required: number } }

/** A large pass waits until the workspace has been idle for five minutes. */
export function canStartNow(job: IndexJob, input: { idleFor: number }): StartCheck {
  if (!requiresIdle(job.pageIds.length)) return { start: true }
  if (input.idleFor >= IDLE_REQUIRED_MS) return { start: true }
  return {
    start: false,
    key: 'index.schedule.waiting-idle',
    params: { idleFor: input.idleFor, required: IDLE_REQUIRED_MS },
  }
}

export interface QueueRow {
  id: string
  workspaceId: string
  kind: JobKind
  state: JobState
  reason: JobReason
  pages: number
  /** Why a queued job is waiting, or null when it is running. */
  waitingKey: string | null
}

/** The diagnostics queue list: state and reason for every pass. */
export function queueView(jobs: readonly IndexJob[]): QueueRow[] {
  return jobs.map((job) => ({
    id: job.id,
    workspaceId: job.workspaceId,
    kind: job.kind,
    state: job.state,
    reason: job.reason,
    pages: job.pageIds.length,
    waitingKey: job.state === 'queued' ? 'index.schedule.queued' : null,
  }))
}

/** Finish a job and start the next queued one for the same workspace. */
export function finishJob(
  queue: readonly IndexJob[],
  jobId: string,
  at: number,
): { queue: IndexJob[]; next: IndexJob | null } {
  const finished = queue.map((job) =>
    job.id === jobId ? { ...job, state: 'finished' as const, finishedAt: at } : job,
  )
  const done = finished.find((job) => job.id === jobId)
  if (!done) return { queue: finished, next: null }
  const nextIndex = finished.findIndex(
    (job) => job.state === 'queued' && job.workspaceId === done.workspaceId,
  )
  if (nextIndex === -1) return { queue: finished, next: null }
  const next: IndexJob = { ...finished[nextIndex]!, state: 'running', startedAt: at }
  return { queue: finished.map((job, index) => (index === nextIndex ? next : job)), next }
}
