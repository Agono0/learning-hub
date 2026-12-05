/**
 * Index staleness, lag and version (spec KNW-243).
 *
 * Every report and panel says how current it is. The index stores the last
 * write version it processed; lag is the number of writes after it, shown as a
 * count and an age. A stale report keeps its rows and labels them, a version
 * mismatch triggers a rebuild with a notice, and a rebuild serves the previous
 * index until it finishes.
 */

/** Bumped whenever the row shape or parsing changes. */
export const INDEX_VERSION = 1

/** Lag above this many seconds is visible in the page information panel. */
export const LAG_VISIBLE_SECONDS = 30

export interface IndexState {
  workspaceId: string
  /** Last workspace write version the index processed. */
  lastWriteVersion: number
  indexVersion: number
  rebuiltAt: number | null
  lagWrites: number
  lagSeconds: number
}

export interface Lag {
  writes: number
  seconds: number
}

export function initialIndexState(input: {
  workspaceId: string
  lastWriteVersion: number
  indexVersion?: number
  rebuiltAt?: number | null
}): IndexState {
  return {
    workspaceId: input.workspaceId,
    lastWriteVersion: input.lastWriteVersion,
    indexVersion: input.indexVersion ?? INDEX_VERSION,
    rebuiltAt: input.rebuiltAt ?? null,
    lagWrites: 0,
    lagSeconds: 0,
  }
}

/** Lag as a write count and an age, from the version the index has seen. */
export function computeLag(input: {
  lastWriteVersion: number
  currentWriteVersion: number
  lastWriteAt: number | null
  now: number
}): Lag {
  const writes = Math.max(0, input.currentWriteVersion - input.lastWriteVersion)
  const seconds =
    writes === 0 || input.lastWriteAt === null
      ? 0
      : Math.max(0, Math.floor((input.now - input.lastWriteAt) / 1000))
  return { writes, seconds }
}

export function withLag(state: IndexState, lag: Lag): IndexState {
  return { ...state, lagWrites: lag.writes, lagSeconds: lag.seconds }
}

/** Marker text for a lagging index, or null when the index is current. */
export function staleMarker(
  lag: Lag,
  options: { thresholdSeconds?: number } = {},
): { key: string; params: { writes: number; seconds: number } } | null {
  const threshold = options.thresholdSeconds ?? LAG_VISIBLE_SECONDS
  if (lag.writes === 0 && lag.seconds <= threshold) return null
  return { key: 'index.stale.marker', params: { writes: lag.writes, seconds: lag.seconds } }
}

/** A lag over 30 seconds is shown in the page information panel, not only in settings. */
export function lagVisibleInPagePanel(lag: Lag, thresholdSeconds = LAG_VISIBLE_SECONDS): boolean {
  return lag.seconds > thresholdSeconds || lag.writes > 0
}

export interface ReportView {
  /** A stale report never hides its rows. */
  showRows: true
  marker: { key: string; params: { writes: number; seconds: number } } | null
  rebuilding: boolean
  key: string
}

/** What a report or panel shows for the current index state. */
export function reportView(input: { state: IndexState; rebuilding: boolean }): ReportView {
  const marker = staleMarker({ writes: input.state.lagWrites, seconds: input.state.lagSeconds })
  return {
    showRows: true,
    marker,
    rebuilding: input.rebuilding,
    key: input.rebuilding ? 'index.report.rebuilding' : 'index.report.current',
  }
}

/** An index built by another application version is incompatible. */
export function versionMismatch(state: IndexState, appIndexVersion: number): boolean {
  return state.indexVersion !== appIndexVersion
}

export type StartupAction =
  | { action: 'serve' }
  | { action: 'rebuild'; notice: { key: string; params: { from: number; to: number } } }

/** Compare the stored index version at startup: a downgrade is a mismatch, not wrong reads. */
export function startupAction(state: IndexState, appIndexVersion: number): StartupAction {
  if (!versionMismatch(state, appIndexVersion)) return { action: 'serve' }
  return {
    action: 'rebuild',
    notice: {
      key: 'index.version.mismatch',
      params: { from: state.indexVersion, to: appIndexVersion },
    },
  }
}

/** A rebuild in progress serves the previous index and says so. */
export function rebuildView(input: { previous: IndexState; startedAt: number }): {
  serving: 'previous'
  rebuilding: true
  key: string
  params: { since: number }
} {
  return {
    serving: 'previous',
    rebuilding: true,
    key: 'index.rebuild.serving-previous',
    params: { since: input.startedAt },
  }
}

/** Record a finished rebuild: the state catches up in one step. */
export function markRebuilt(
  state: IndexState,
  at: number,
  indexVersion = INDEX_VERSION,
): IndexState {
  return {
    ...state,
    indexVersion,
    rebuiltAt: at,
    lagWrites: 0,
    lagSeconds: 0,
  }
}

/** The index caught up: the stale line clears without a reload. */
export function catchUp(state: IndexState, lastWriteVersion: number): IndexState {
  return { ...state, lastWriteVersion, lagWrites: 0, lagSeconds: 0 }
}

/**
 * How stale the index is without a write version (KNW-243 rule 1): the pages whose body changed
 * after the build, and the oldest of those writes. This build writes index rows inside the save
 * transaction, so there is no queue and no write counter to lag behind; what can still be old is a
 * workspace that was edited on another device before the index caught up, and this counts it.
 */
export function changedSinceBuild(
  pages: readonly { id: string; updatedAt: number }[],
  builtAt: number | null,
): { count: number; oldestAt: number | null } {
  if (builtAt === null) return { count: pages.length, oldestAt: null }
  let count = 0
  let oldestAt: number | null = null
  for (const page of pages) {
    if (page.updatedAt <= builtAt) continue
    count++
    if (oldestAt === null || page.updatedAt < oldestAt) oldestAt = page.updatedAt
  }
  return { count, oldestAt }
}

/** The marker a report shows for a count of pages changed since the build, or null when none did. */
export function changedMarker(
  changed: { count: number; oldestAt: number | null },
  now: number,
): { key: string; params: { pages: number; seconds: number } } | null {
  if (changed.count === 0) return null
  const seconds =
    changed.oldestAt === null ? 0 : Math.max(0, Math.floor((now - changed.oldestAt) / 1000))
  return { key: 'index.stale.changed', params: { pages: changed.count, seconds } }
}
