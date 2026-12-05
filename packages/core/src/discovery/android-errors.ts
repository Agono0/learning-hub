/**
 * Android discovery error states (spec 25-platform-specific PLAT-150, rules 1 to 4).
 *
 * Three failure modes decide everything the Nearby sheet shows on Android: a denied runtime
 * permission, a device without Google Play services, and battery-saver throttling (DISC-015).
 * The rules are pure and live here; the sheet, the banner and the notice are drawn from what
 * these functions return, so the copy, the retry action and the settings link can never drift
 * between screens.
 *
 * The two properties worth keeping while editing this file:
 * - No error state is a dead end. Every presentation carries a retry action and keeps manual
 *   pairing-code entry available (rule 4), because a permission refusal must never cost the user
 *   their sync.
 * - The denial count is session state, not a stored value (PLAT-150 data). Nothing here persists:
 *   a fresh launch is a fresh chance to ask, with the rationale first.
 */

/** The three Android discovery failure modes (PLAT-150). */
export const ANDROID_DISCOVERY_ERRORS = [
  'permission_denied',
  'google_services_missing',
  'battery_saver',
] as const

export type AndroidDiscoveryError = (typeof ANDROID_DISCOVERY_ERRORS)[number]

/**
 * The bridge's deep link to this app's system settings page. The native side turns it into the
 * ACTION_APPLICATION_DETAILS_SETTINGS intent; nothing here talks to the OS.
 */
export const ANDROID_APP_SETTINGS_LINK = 'app-settings:'

/** Per-session denial memory. In memory only, by design (PLAT-150 data). */
export interface AndroidAskState {
  sessionDenials: number
}

export type AndroidAskAction = 'ask' | 'rationale' | 'open_settings'

export interface AndroidAskStep {
  action: AndroidAskAction
  /** Whether the OS prompt may be raised after this step. Never true once settings are offered. */
  systemPrompt: boolean
  /** Why this step, for the sheet's subtext and for tests. */
  reason: 'first_ask' | 'second_ask' | 'denied_twice'
}

/**
 * What to do next about the nearby-devices permission (rule 1): rationale sheet and re-ask on the
 * first refusal, a settings deep link after the second, and never a third system prompt in the
 * same session.
 */
export function nextAndroidPermissionAsk(state: AndroidAskState): AndroidAskStep {
  if (state.sessionDenials <= 0) {
    return { action: 'ask', systemPrompt: true, reason: 'first_ask' }
  }
  if (state.sessionDenials === 1) {
    return { action: 'rationale', systemPrompt: true, reason: 'second_ask' }
  }
  return { action: 'open_settings', systemPrompt: false, reason: 'denied_twice' }
}

/** Records one refusal. The caller owns the state; this only advances it. */
export function recordAndroidDenial(state: AndroidAskState): AndroidAskState {
  return { sessionDenials: state.sessionDenials + 1 }
}

/** Where an error state is allowed to appear (rule 3: battery saver is never a dialog). */
export type AndroidErrorSurface = 'sheet' | 'banner' | 'notice'

export interface AndroidErrorPresentation {
  error: AndroidDiscoveryError
  surface: AndroidErrorSurface
  /** Never true: no Android discovery error blocks the user (rule 4). */
  blocking: false
  /** The settings deep link, only where a settings pane can fix the state. */
  deepLink?: string
  /** Manual pairing-code entry stays reachable from every state (rule 4). */
  manualPairingCode: true
  /** Shown once per session for the states that are a one-time banner (rule 2). */
  oncePerSession: boolean
  /** Message key for the localized copy. */
  copyKey: string
}

/** The sheet, banner or notice one error state gets (rules 2 and 3). */
export function androidErrorPresentation(error: AndroidDiscoveryError): AndroidErrorPresentation {
  switch (error) {
    case 'permission_denied':
      return {
        error,
        surface: 'sheet',
        blocking: false,
        deepLink: ANDROID_APP_SETTINGS_LINK,
        manualPairingCode: true,
        oncePerSession: false,
        copyKey: 'platform.android.permission_denied',
      }
    case 'google_services_missing':
      return {
        error,
        surface: 'banner',
        blocking: false,
        manualPairingCode: true,
        oncePerSession: true,
        copyKey: 'platform.android.google_services_missing',
      }
    case 'battery_saver':
      return {
        error,
        surface: 'notice',
        blocking: false,
        manualPairingCode: true,
        oncePerSession: false,
        copyKey: 'platform.android.battery_saver',
      }
  }
}

export type AndroidRetryAction = 'reask_permission' | 'recheck_services' | 'retry_scan'

/** Every state has a retry (rule 4); the action names what the button does. */
export function androidRetryAction(error: AndroidDiscoveryError): AndroidRetryAction {
  switch (error) {
    case 'permission_denied':
      return 'reask_permission'
    case 'google_services_missing':
      return 'recheck_services'
    case 'battery_saver':
      return 'retry_scan'
  }
}
