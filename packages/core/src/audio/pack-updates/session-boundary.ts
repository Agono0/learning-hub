/**
 * When an installed pack may pick up a new version (AMB-3800).
 *
 * A scene that changes under a running session is a bug the user cannot see
 * coming, so an update is applied between sessions and never inside one. The
 * rules here decide only timing and failure; the marketplace owns the version
 * arithmetic and the pin.
 */

/** The two moments a check may run. There is no timer (rule 1). */
export const UPDATE_CHECK_TRIGGERS = ['app_start', 'marketplace_open'] as const
export type UpdateCheckTrigger = (typeof UPDATE_CHECK_TRIGGERS)[number]

export interface PackVersionState {
  packId: string
  installedVersion: number
  availableVersion: number | null
  /** Version the running session holds open, when one does. */
  heldVersion?: number
}

export interface UpdateDecision {
  apply: boolean
  /** Rule that decided it, so the details screen can explain without guessing. */
  reason:
    'no_update' | 'pinned' | 'held_by_session' | 'applies_between_sessions' | 'check_trigger_only'
  targetVersion: number | null
}

/**
 * Whether a check may run at all. A timer is not one of the triggers, so a
 * caller that asks on a timer gets a refusal rather than a silent pass.
 */
export function checkAllowed(trigger: string): boolean {
  return (UPDATE_CHECK_TRIGGERS as readonly string[]).includes(trigger)
}

/**
 * Whether this pack updates now. A pack held by a running session keeps the
 * version the session started with (rules 2 and 3), and a pinned pack never
 * updates (AMB-3801 rule 2).
 */
export function decideUpdate(input: {
  state: PackVersionState
  trigger: string
  sessionRunning: boolean
  pinnedVersion: number | null
}): UpdateDecision {
  const { state } = input
  if (!checkAllowed(input.trigger)) {
    return { apply: false, reason: 'check_trigger_only', targetVersion: null }
  }
  if (state.availableVersion === null || state.availableVersion <= state.installedVersion) {
    return { apply: false, reason: 'no_update', targetVersion: null }
  }
  if (input.pinnedVersion !== null) {
    return { apply: false, reason: 'pinned', targetVersion: null }
  }
  if (input.sessionRunning || state.heldVersion !== undefined) {
    return { apply: false, reason: 'held_by_session', targetVersion: null }
  }
  return { apply: true, reason: 'applies_between_sessions', targetVersion: state.availableVersion }
}

/**
 * The version a running session keeps using, whatever an update decided. A
 * session that started before an update finishes on the version it started
 * with, so this never returns the available version.
 */
export function versionForSession(state: PackVersionState, sessionStartedVersion: number): number {
  return state.heldVersion ?? sessionStartedVersion
}

/**
 * A failed update leaves the previous version installed and reports once
 * (rule 6). The installed version is returned unchanged, and the report is a
 * value the details screen shows rather than a log line nobody reads.
 */
export function failedUpdate(
  state: PackVersionState,
  error: string,
): { installedVersion: number; reported: string } {
  return { installedVersion: state.installedVersion, reported: error }
}

/** The two lines the pack details show (rule 4). */
export function versionLines(state: PackVersionState): {
  installed: string
  available: string | null
} {
  return {
    installed: String(state.installedVersion),
    available: state.availableVersion === null ? null : String(state.availableVersion),
  }
}
