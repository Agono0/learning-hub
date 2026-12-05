/**
 * @file tabs-and-versions.ts
 * @description Multi-tab write leadership, storage version checks and refresh-loop breaking (spec 25,
 * PLAT-788, PLAT-792, PLAT-793, PLAT-786).
 *
 * Pure and clock-injected. Tabs elect one writer by heartbeat; readers stay fully functional. Stored data and
 * app shell carry versions, and a mismatch triggers one controlled refresh, never a loop.
 */

/** A leader is considered dead after this long without a heartbeat (PLAT-788 rule 2, proposal 5 s). */
export const LEADER_TIMEOUT_MS = 5000
/** Heartbeat interval; well under the timeout so one missed beat is not a death. */
export const HEARTBEAT_MS = 1500

export interface LeaderRecord {
  tabId: string
  /** When the leader last wrote its heartbeat, in the shared clock of the store. */
  beatAtMs: number
}

export type LeadershipDecision =
  { role: 'leader'; record: LeaderRecord } | { role: 'follower'; leaderTabId: string }

/**
 * Decide this tab's role from the shared record. A live leader keeps the role, a dead or missing one is
 * taken over. Ties resolve by tab id so two tabs reading at once converge on the same winner.
 */
export function decideLeadership(
  tabId: string,
  current: LeaderRecord | null,
  nowMs: number,
): LeadershipDecision {
  const alive = current !== null && nowMs - current.beatAtMs < LEADER_TIMEOUT_MS
  if (alive && current) {
    if (current.tabId === tabId) return { role: 'leader', record: { tabId, beatAtMs: nowMs } }
    return { role: 'follower', leaderTabId: current.tabId }
  }
  return { role: 'leader', record: { tabId, beatAtMs: nowMs } }
}

/** When two tabs both claimed leadership in the same tick, the lower tab id keeps it. */
export function resolveClaims(claims: LeaderRecord[]): string | null {
  if (claims.length === 0) return null
  return (
    [...claims].sort((a, b) => b.beatAtMs - a.beatAtMs || a.tabId.localeCompare(b.tabId))[0]
      ?.tabId ?? null
  )
}

export interface StorageVersions {
  /** Version of the stored data layout. */
  data: number
  /** Version of the app shell (service worker cache) that served this page. */
  shell: string
}

export type VersionCheck =
  | { action: 'none' }
  | { action: 'migrate'; from: number; to: number }
  | { action: 'refresh'; reason: 'shell_mismatch' }
  | { action: 'downgrade_blocked'; stored: number; supported: number }

/** Compare stored versions with what this build expects (PLAT-792, PLAT-793 rule 1). */
export function checkVersions(
  stored: StorageVersions | null,
  expected: StorageVersions,
): VersionCheck {
  if (stored === null) return { action: 'none' }
  if (stored.data > expected.data) {
    // Data written by a newer build: never open it with older code, and never "migrate" backwards.
    return { action: 'downgrade_blocked', stored: stored.data, supported: expected.data }
  }
  if (stored.data < expected.data)
    return { action: 'migrate', from: stored.data, to: expected.data }
  if (stored.shell !== expected.shell) return { action: 'refresh', reason: 'shell_mismatch' }
  return { action: 'none' }
}

/** Refreshes allowed inside the window before the loop breaker trips (PLAT-793 rule 2, proposal). */
export const REFRESH_LOOP_LIMIT = 2
export const REFRESH_LOOP_WINDOW_MS = 60_000

/** Record a controlled refresh and say whether another is allowed. Returns the pruned history. */
export function recordRefresh(
  history: readonly number[],
  nowMs: number,
): { allowed: boolean; history: number[] } {
  const recent = history.filter((t) => nowMs - t < REFRESH_LOOP_WINDOW_MS)
  if (recent.length >= REFRESH_LOOP_LIMIT) return { allowed: false, history: recent }
  return { allowed: true, history: [...recent, nowMs] }
}

export interface MigrationStep {
  from: number
  to: number
}

/**
 * Plan idempotent, resumable migration steps from `current` to `target` over the available steps. Returns
 * null when the chain has a gap, so an unsupported jump is refused instead of attempted.
 */
export function planMigrations(
  current: number,
  target: number,
  available: readonly MigrationStep[],
): MigrationStep[] | null {
  const plan: MigrationStep[] = []
  let at = current
  while (at < target) {
    const step = available.find((s) => s.from === at && s.to > at && s.to <= target)
    if (!step) return null
    plan.push(step)
    at = step.to
  }
  return plan
}

/**
 * Detect eviction on launch (PLAT-786 rule 1): the app remembers a marker it wrote earlier; if the marker is
 * gone but the app has launched before, the browser cleared its storage.
 */
export function detectEviction(input: {
  hasLaunchedBefore: boolean
  markerPresent: boolean
}): boolean {
  return input.hasLaunchedBefore && !input.markerPresent
}
