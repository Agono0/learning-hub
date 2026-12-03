/**
 * Installable app shell: cache and update rules (AMB-1006).
 *
 * The shell caches the app code, the fonts and the last session snapshot so the
 * focus screen opens offline, and it caches nothing else: no documents, no
 * notes, no personal content beyond that snapshot. An update is fetched in the
 * background and applied on the next launch, never during a running session. The
 * install hint is offered once and dismissing it is permanent.
 */

/** What the shell may keep on the device (rules 2 and 6). */
export const CACHED_ENTRIES = ['app-code', 'fonts', 'session-snapshot'] as const
export const NEVER_CACHED_ENTRIES = ['documents', 'notes', 'messages', 'personal-content'] as const

export const UPDATE_AFTER_SESSION_KEY = 'ambient.update.after-session'
export const INSTALL_HINT_KEY = 'ambient.install.hint'

export interface InstallHintRequest {
  /** The user dismissed the hint before. */
  dismissed: boolean
  alreadyInstalled: boolean
}

/** Whether to show the single install hint (rule 1). */
export function installHint(req: InstallHintRequest): { show: boolean; permanentDismiss: true } {
  return { show: !req.dismissed && !req.alreadyInstalled, permanentDismiss: true }
}

/** True only for the entries the shell may cache (rule 6). */
export function cacheEntryAllowed(entry: string): boolean {
  return (CACHED_ENTRIES as readonly string[]).includes(entry)
}

export type UpdateDecision =
  { apply: 'now' } | { apply: 'next-launch' } | { apply: 'after-session'; messageKey: string }

/** When a fetched update may be applied (rules 3 and 4). */
export function updateDecision(req: { sessionRunning: boolean }): UpdateDecision {
  if (req.sessionRunning) {
    return { apply: 'after-session', messageKey: UPDATE_AFTER_SESSION_KEY }
  }
  return { apply: 'next-launch' }
}

export interface OfflineStartRequest {
  /** Age of the cached snapshot, or null when there is none. */
  snapshotAgeMs: number | null
}

/** The focus screen opens offline from the snapshot, with actions that need the network off (rule 5). */
export function offlineStart(req: OfflineStartRequest): {
  screen: 'focus'
  showsAge: boolean
  disabledActions: string[]
} {
  const hasSnapshot = req.snapshotAgeMs !== null
  return {
    screen: 'focus',
    showsAge: hasSnapshot,
    disabledActions: hasSnapshot ? ['sync', 'share'] : ['sync', 'share', 'start-session'],
  }
}
