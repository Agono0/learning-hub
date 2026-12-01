/**
 * @file index.ts
 * @description Android, iOS and window-management edge rules (spec 25, PLAT-866..889).
 *
 * Pure, no I/O. Capability checks use runtime APIs, never device lists (PLAT-866 rule 1);
 * cross-window edits serialize through the store, never UI events (PLAT-884 rule 1);
 * window telemetry records geometry only, never titles or content (PLAT-889 rule 1).
 */

/** User input checkpoints within 2 seconds so process death never loses more (PLAT-867 rule 1, proposal). */
export const INPUT_CHECKPOINT_BOUND_MS = 2000

/** Restoration after process death returns to the exact screen state (PLAT-867 rule 2). */
export function processDeathRestoration(): 'exact-screen-state' {
  return 'exact-screen-state'
}

/** Capability checks use runtime APIs, never device lists (PLAT-866 rule 1). */
export function capabilityCheckSource(): 'runtime-apis' {
  return 'runtime-apis'
}

/** Picker cancellations leave no partial state (PLAT-869 rule 1). */
export function pickerCancelLeavesState(): false {
  return false
}

/** Haptic-off system settings are always respected (PLAT-871 rule 2). */
export function systemHapticsOffRespected(): true {
  return true
}

/** Widget provider death recovers on the next update tick (PLAT-873 rule 1). */
export function widgetProviderDeathRecovery(): 'next-update-tick' {
  return 'next-update-tick'
}

/** Tier degradation from owner to watcher explains the difference honestly (PLAT-872 rule 2). */
export function tierDegradationExplained(): true {
  return true
}

/** Missing iOS haptic support degrades silently (PLAT-879 rule 2). */
export function missingHapticsSurface(): 'silent-degrade' {
  return 'silent-degrade'
}

/** Mandatory update flows explain the reason (PLAT-878 rule 2). */
export function mandatoryUpdateExplains(): true {
  return true
}

/** Windows migrate off a disconnected display within 1 second (PLAT-883 rule 1, proposal). */
export const DISPLAY_MIGRATION_BOUND_MS = 1000

/** Saved states never restore blindly (PLAT-882 rule 2). */
export function blindWindowRestore(): false {
  return false
}

/** Cross-window edits serialize through the same store (PLAT-884 rule 1). */
export function crossWindowEditChannel(): 'shared-store' {
  return 'shared-store'
}

/** Screen wake lock releases on every exit path including crashes (PLAT-885 rule 2). */
export function wakeLockLeaksOnCrash(): false {
  return false
}

/** Deep links during startup queue until the router is ready (PLAT-886 rule 2). */
export function startupDeepLinkHandling(): 'queue-until-router-ready' {
  return 'queue-until-router-ready'
}

/** Window telemetry records geometry and display counts only (PLAT-889 rule 1). */
export const WINDOW_TELEMETRY_FIELDS = ['geometry', 'display-count'] as const

export function windowTelemetryIncludesTitles(): false {
  return false
}
