/**
 * Workspace retention settings (spec 15.8, RET-001). A workspace states how long it keeps each
 * kind of data it produces, and this module decides what a run would delete, what it would keep,
 * and when a run is too large to be trusted to a single pass.
 *
 * The periods here are proposals. Nothing in this file is measured against a legal requirement, and
 * no vendor's period is adopted: a workspace sets its own value and the defaults are only a
 * starting point.
 *
 * The planner is pure and takes the clock as an argument, so a test can move time forward without
 * waiting for it.
 */

/** The kinds of data a workspace sets a period for (RET-001 rule 1). */
export const WORKSPACE_RETENTION_KINDS = [
  'version_history',
  'deleted_pages',
  'export_archives',
  'notification_logs',
  'audit_entries',
] as const

export type WorkspaceRetentionKind = (typeof WORKSPACE_RETENTION_KINDS)[number]

/**
 * "Keep forever" is a value, not the absence of a setting (RET-001 rule 2). A missing period is a
 * configuration error, so nothing can end up kept forever because someone forgot to answer.
 */
export const KEEP_FOREVER = 'keep-forever' as const

export type RetentionPeriod = number | typeof KEEP_FOREVER

export type RetentionSettings = Record<WorkspaceRetentionKind, RetentionPeriod>

/** Starting points only: a proposal per kind, to be replaced once real storage is measured. */
export const DEFAULT_WORKSPACE_RETENTION: RetentionSettings = {
  version_history: 90,
  deleted_pages: 30,
  export_archives: 7,
  notification_logs: 180,
  audit_entries: 365,
}

/** The longest period a workspace may set, so a typo cannot mean "forever" by accident. */
export const MAX_RETENTION_DAYS = 3650

export interface RetentionProblem {
  kind: WorkspaceRetentionKind
  problem: 'missing' | 'not-a-period'
  detail: string
}

export type NormalizedRetention =
  { ok: true; settings: RetentionSettings } | { ok: false; problems: RetentionProblem[] }

/**
 * Read a stored settings row into a complete settings object, or say exactly which kinds are
 * unanswered. A `null` or missing value is `missing`, never `keep-forever`.
 */
export function normalizeWorkspaceRetention(
  input: Partial<Record<WorkspaceRetentionKind, unknown>> | null | undefined,
): NormalizedRetention {
  const problems: RetentionProblem[] = []
  const settings = {} as RetentionSettings
  for (const kind of WORKSPACE_RETENTION_KINDS) {
    const value = input?.[kind]
    if (value === undefined || value === null) {
      problems.push({
        kind,
        problem: 'missing',
        detail: `no period is set for ${kind}; write "keep-forever" to keep it on purpose`,
      })
      continue
    }
    if (value === KEEP_FOREVER) {
      settings[kind] = KEEP_FOREVER
      continue
    }
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > MAX_RETENTION_DAYS
    ) {
      problems.push({
        kind,
        problem: 'not-a-period',
        detail: `${kind} must be a whole number of days from 1 to ${MAX_RETENTION_DAYS}, or "keep-forever"`,
      })
      continue
    }
    settings[kind] = value
  }
  return problems.length > 0 ? { ok: false, problems } : { ok: true, settings }
}

const DAY_MS = 86_400_000

/** The instant before which an item of this kind is past its period, or null when it never is. */
export function workspaceRetentionCutoffMs(period: RetentionPeriod, nowMs: number): number | null {
  if (period === KEEP_FOREVER || !Number.isFinite(nowMs)) return null
  return nowMs - period * DAY_MS
}

/** A row the run has to judge. `pinned` marks the things a run may never remove (rule 4). */
export interface RetentionRunItem {
  id: number
  kind: WorkspaceRetentionKind
  /** Last touch (created, edited or ended), epoch ms. */
  lastAtMs: number
  /** The current version of a page, a live card, or a member's own content while they exist. */
  pinned?: 'current-version' | 'live-card' | 'member-content' | null
}

export interface RetentionKindRun {
  kind: WorkspaceRetentionKind
  period: RetentionPeriod
  removedIds: number[]
  removedCount: number
  /** Oldest and newest of what this run removes, epoch ms, null when it removes nothing. */
  oldestRemovedMs: number | null
  newestRemovedMs: number | null
  /** Kept because they are current, live or a member's own content. */
  keptPinned: number
  /** Kept because the period has not passed yet. */
  keptInPeriod: number
  /** Set when the run refused this kind: deleting it in one pass would be a wipe, not a cleanup. */
  paused?: { eligible: number; total: number; share: number }
}

export interface RetentionRunPlan {
  kinds: RetentionKindRun[]
  pausedKinds: WorkspaceRetentionKind[]
  removedTotal: number
}

/** The share of a kind one run may remove before it pauses and reports instead (rule 7). */
export const MASS_DELETION_SHARE = 0.25

/** Rows per kind in one pass, so a large workspace is cleaned up over several runs. */
export const RETENTION_RUN_BATCH_SIZE = 500

export interface RetentionRunInput {
  settings: RetentionSettings
  items: readonly RetentionRunItem[]
  nowMs: number
  /** Overridable for a workspace that wants a stricter or looser guard than the default. */
  share?: number
  batchSize?: number
}

/**
 * Decide one run: which ids each kind removes, what it keeps and why, and which kinds pause
 * because the pass would delete more than `share` of everything that kind holds.
 *
 * A paused kind removes nothing this run; the caller reports it and the owner decides. That is the
 * difference between a misconfigured period and a workspace emptied overnight.
 */
export function planWorkspaceRetentionRun(input: RetentionRunInput): RetentionRunPlan {
  const share =
    typeof input.share === 'number' && input.share > 0 && input.share <= 1
      ? input.share
      : MASS_DELETION_SHARE
  const batchSize =
    Number.isInteger(input.batchSize) && (input.batchSize ?? 0) > 0
      ? (input.batchSize as number)
      : RETENTION_RUN_BATCH_SIZE

  const kinds: RetentionKindRun[] = []
  const pausedKinds: WorkspaceRetentionKind[] = []
  let removedTotal = 0

  for (const kind of WORKSPACE_RETENTION_KINDS) {
    const period = input.settings[kind]
    const items = input.items.filter((item) => item.kind === kind)
    const run: RetentionKindRun = {
      kind,
      period,
      removedIds: [],
      removedCount: 0,
      oldestRemovedMs: null,
      newestRemovedMs: null,
      keptPinned: 0,
      keptInPeriod: 0,
    }
    const cutoff = workspaceRetentionCutoffMs(period, input.nowMs)
    const eligible: RetentionRunItem[] = []
    for (const item of items) {
      if (item.pinned) {
        run.keptPinned += 1
        continue
      }
      if (cutoff === null || !Number.isFinite(item.lastAtMs) || item.lastAtMs > cutoff) {
        run.keptInPeriod += 1
        continue
      }
      eligible.push(item)
    }
    if (eligible.length > 0 && items.length > 0 && eligible.length > share * items.length) {
      run.paused = { eligible: eligible.length, total: items.length, share }
      pausedKinds.push(kind)
      kinds.push(run)
      continue
    }
    eligible.sort((a, b) => a.lastAtMs - b.lastAtMs || a.id - b.id)
    const chosen = eligible.slice(0, batchSize)
    run.removedIds = chosen.map((item) => item.id)
    run.removedCount = chosen.length
    if (chosen.length > 0) {
      run.oldestRemovedMs = chosen[0].lastAtMs
      run.newestRemovedMs = chosen[chosen.length - 1].lastAtMs
    }
    run.keptInPeriod += eligible.length - chosen.length
    removedTotal += chosen.length
    kinds.push(run)
  }

  return { kinds, pausedKinds, removedTotal }
}

export interface ShorteningNotice {
  kind: WorkspaceRetentionKind
  from: RetentionPeriod
  to: RetentionPeriod
  /** Items already past the new, shorter period: the next run removes them. */
  willDelete: number
  oldestMs: number | null
  /** What the confirmation says, in the words the owner reads. */
  sentence: string
}

/**
 * The confirmation a shorter period needs (RET-001 rule 5): name what the next run will delete,
 * how many, and how old the oldest is. A change that only lengthens a period, or that changes
 * nothing, returns no notice.
 */
export function shorteningNotices(
  previous: RetentionSettings,
  next: RetentionSettings,
  items: readonly RetentionRunItem[],
  nowMs: number,
): ShorteningNotice[] {
  const notices: ShorteningNotice[] = []
  for (const kind of WORKSPACE_RETENTION_KINDS) {
    const from = previous[kind]
    const to = next[kind]
    if (from === KEEP_FOREVER && to === KEEP_FOREVER) continue
    if (from === to) continue
    // keep-forever -> a number is a shortening; a number -> keep-forever is not.
    const shortens = to === KEEP_FOREVER ? false : from === KEEP_FOREVER || to < from
    if (!shortens) continue
    const cutoff = workspaceRetentionCutoffMs(to, nowMs)
    const doomed = items.filter(
      (item) =>
        item.kind === kind &&
        !item.pinned &&
        cutoff !== null &&
        Number.isFinite(item.lastAtMs) &&
        item.lastAtMs <= cutoff,
    )
    const oldest = doomed.length > 0 ? Math.min(...doomed.map((item) => item.lastAtMs)) : null
    const fromText = from === KEEP_FOREVER ? 'kept forever' : `${from} days`
    const toText = to === KEEP_FOREVER ? 'kept forever' : `${to} days`
    const count = doomed.length
    notices.push({
      kind,
      from,
      to,
      willDelete: count,
      oldestMs: oldest,
      sentence:
        count === 0
          ? `${kind} goes from ${fromText} to ${toText}; nothing it holds is past the new period yet.`
          : `${kind} goes from ${fromText} to ${toText}; the next run deletes ${count} ${count === 1 ? 'item' : 'items'}, the oldest from ${isoDay(oldest as number)}.`,
    })
  }
  return notices
}

/** The UTC day of an instant, as the date a confirmation names. */
export function isoDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

/** One kind's line in the record of a run (RET-001 rule 3). */
export interface RetentionKindRecord {
  kind: WorkspaceRetentionKind
  period: RetentionPeriod
  removedCount: number
  oldestRemovedMs: number | null
  newestRemovedMs: number | null
  /** True when the run refused this kind rather than cleaning it. */
  paused: boolean
  /** How many rows the paused kind would have removed, when it paused. */
  pausedEligible?: number
}

export interface RetentionRunRecord {
  ranAtMs: number
  kinds: RetentionKindRecord[]
  removedTotal: number
  pausedKinds: WorkspaceRetentionKind[]
}

/**
 * Turn a plan into the record the job keeps and the owner reads: the count per kind, the oldest and
 * newest item removed, and which kinds paused. Nothing here re-plans; it reports what the plan
 * already decided, so the record cannot disagree with what the run did.
 */
export function retentionRunRecord(plan: RetentionRunPlan, ranAtMs: number): RetentionRunRecord {
  return {
    ranAtMs,
    removedTotal: plan.removedTotal,
    pausedKinds: [...plan.pausedKinds],
    kinds: plan.kinds.map((run) => ({
      kind: run.kind,
      period: run.period,
      removedCount: run.removedCount,
      oldestRemovedMs: run.oldestRemovedMs,
      newestRemovedMs: run.newestRemovedMs,
      paused: run.paused !== undefined,
      ...(run.paused === undefined ? {} : { pausedEligible: run.paused.eligible }),
    })),
  }
}

/** The record as one sentence an owner reads on the retention settings screen. */
export function describeRetentionRun(record: RetentionRunRecord): string {
  if (record.removedTotal === 0 && record.pausedKinds.length === 0) {
    return `The run on ${isoDay(record.ranAtMs)} removed nothing; every kind is inside its period.`
  }
  const parts: string[] = []
  if (record.removedTotal > 0) {
    const oldest = record.kinds
      .map((k) => k.oldestRemovedMs)
      .filter((ms): ms is number => ms !== null)
      .sort((a, b) => a - b)[0]
    parts.push(
      `removed ${record.removedTotal} ${record.removedTotal === 1 ? 'item' : 'items'}` +
        (oldest === undefined ? '' : `, the oldest from ${isoDay(oldest)}`),
    )
  }
  if (record.pausedKinds.length > 0) {
    parts.push(
      `paused ${record.pausedKinds.length} ${record.pausedKinds.length === 1 ? 'kind' : 'kinds'} (${record.pausedKinds.join(', ')}) because one pass would delete too much`,
    )
  }
  return `The run on ${isoDay(record.ranAtMs)} ${parts.join(' and ')}.`
}
