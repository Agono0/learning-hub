/**
 * @file index.ts
 * @description Device and install rules: scope root, Samsung One UI, software rendering, web
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * memory, the low-resource lab, passkeys, trackpad gestures, first run, side-by-side installs,
 * store review, the Android back contract and sideload consent
 * (spec 25, PLAT-000, 441, 774, 775, 777, 784, 785, 804, 859, 861, 862, 868, 870).
 *
 * Pure, no I/O. These are the entries where the device or the store has the last word: a battery
 * manager that kills background work, a store that forbids a self-updater, a GPU that is not
 * there. The rules keep the app honest about what it can still do.
 */

/**
 * The scope root: this folder holds per-platform behavior of the same feature, and nothing here
 * may need a paid store or service (PLAT-000).
 */
export function platformScopeRoot(): { scope: 'per-platform-behavior'; paidStoreRequired: false } {
  return { scope: 'per-platform-behavior', paidStoreRequired: false }
}

/** What the app does when Samsung's battery manager kills a background window (PLAT-441 rule 1). */
export function samsungBackgroundKill(): { notice: true; settingsPath: 'named-or-generic' } {
  return { notice: true, settingsPath: 'named-or-generic' }
}

/** Samsung settings paths are unverified per One UI version, so an unknown path uses the generic one (r4). */
export function samsungSettingsPath(
  known: boolean,
): 'samsung-settings' | 'generic-battery-exemption' {
  return known ? 'samsung-settings' : 'generic-battery-exemption'
}

/** Samsung's separate nearby-devices prompt is named in the rationale sheet (PLAT-441 rule 2). */
export function samsungNearbyPermissionNamed(): true {
  return true
}

/** Dual Messenger and Secure Folder installs are separate instances the app never bridges (rule 3). */
export function samsungInstancesBridged(): false {
  return false
}

/** GPU unavailability falls back to software rendering with reduced effects (PLAT-774 rule 1). */
export function renderingTier(gpuAvailable: boolean): 'gpu' | 'software-reduced-effects' {
  return gpuAvailable ? 'gpu' : 'software-reduced-effects'
}

/** Fallback detection caches per device and logs for the device class (PLAT-774 rules 2 and 4). */
export function fallbackCachedPerDevice(): true {
  return true
}

/** Visual parity documents per fallback tier (PLAT-774 rule 3). */
export function visualParityPerTier(): true {
  return true
}

/** Large lists virtualize inside browser memory budgets (PLAT-775 rule 1). */
export function listsVirtualize(): true {
  return true
}

/** Media streams instead of buffering fully (PLAT-775 rule 2). */
export function mediaStreams(): true {
  return true
}

/** Approaching the memory ceiling sheds caches rather than crashing (PLAT-775 rule 3). */
export function memoryPressureAction(): 'shed-caches' {
  return 'shed-caches'
}

/** Tab crash recovery restores the last safe state (PLAT-775 rule 4). */
export function tabCrashRecovery(): 'last-safe-state' {
  return 'last-safe-state'
}

/** The lab keeps reference low-end devices per platform, reviewed annually (PLAT-777 rules 1, 4). */
export function lowResourceLabReviewAnnual(): true {
  return true
}

/** CI emulated profiles approximate the lab for regression screening (PLAT-777 rule 2). */
export function ciEmulatedProfiles(): true {
  return true
}

/** Lab results record per release (PLAT-777 rule 3). */
export function labResultsPerRelease(): true {
  return true
}

/** Passkey enrollment is offered at natural moments, never as a modal interruption (PLAT-784 r1). */
export function passkeyEnrollmentMoment(
  moment: 'sign-up' | 'security-settings' | 'interstitial',
): boolean {
  return moment !== 'interstitial'
}

/** Dismissal is remembered per device (PLAT-784 rule 3). */
export function passkeyDismissalRememberedPerDevice(): true {
  return true
}

/** Education explains where the passkey lives in plain language and localizes (PLAT-784 r2, r4). */
export function passkeyEducationLocalized(): true {
  return true
}

/** Passkey logs record ceremony outcomes and error classes, never credential material (PLAT-785 r1). */
export interface PasskeyCeremonyLog {
  outcome: 'offered' | 'started' | 'completed' | 'failed'
  errorClass: string | null
  credentialMaterial: false
}

export function passkeyCeremonyLog(
  outcome: PasskeyCeremonyLog['outcome'],
  errorClass: string | null,
): PasskeyCeremonyLog {
  return { outcome, errorClass, credentialMaterial: false }
}

/** Funnel metrics are aggregate only, and passkey screens carry no third-party analytics (r2, r3). */
export function passkeyFunnelAggregateOnly(): true {
  return true
}

export function passkeyThirdPartyAnalytics(): false {
  return false
}

/** Trackpad gestures follow platform conventions and OS natural scrolling (PLAT-804 rules 1, 2). */
export function trackpadRespectsNaturalScrolling(): true {
  return true
}

/** High-resolution scroll events never double-apply (PLAT-804 rule 3). */
export function scrollAppliesOnce(events: number): number {
  return events > 0 ? 1 : 0
}

/** Variance records per platform (PLAT-804 rule 4). */
export function trackpadVarianceRecord(platform: string): { platform: string; recorded: true } {
  return { platform, recorded: true }
}

/** Install paths that share one first-run contract (PLAT-859 rule 1). */
export const INSTALL_PATHS = ['store', 'sideload', 'enterprise'] as const
export type InstallPath = (typeof INSTALL_PATHS)[number]

/** Path-specific steps adapt without changing the contract (PLAT-859 rule 2). */
export function firstRunContract(): 'shared' {
  return 'shared'
}

/** First-run completion records per path for funnel analysis (PLAT-859 rule 3). */
export function firstRunCompletion(path: InstallPath): { path: InstallPath; recorded: true } {
  return { path, recorded: true }
}

/** Side-by-side installs isolate data per install identity (PLAT-861 rule 1). */
export function sideBySideIsolatesData(): true {
  return true
}

/** Shared resources follow the documented owner rules (PLAT-861 rule 2). */
export function sharedResourceOwner(): 'documented-owner' {
  return 'documented-owner'
}

/** A conflict logs both install identities (PLAT-861 rule 4). */
export function installConflictLog(a: string, b: string): { identities: readonly string[] } {
  return { identities: [a, b] }
}

/** Install-time behavior follows each store's rules (PLAT-862 rule 1). */
export function storeRulesFollowed(): true {
  return true
}

/** A store that forbids a self-updater gets the store update path instead (PLAT-862 rule 2). */
export function updaterAllowedInStore(forbidsSelfUpdate: boolean): 'store-updates' | 'self-update' {
  return forbidsSelfUpdate ? 'store-updates' : 'self-update'
}

/** Store variants document their differences (PLAT-862 rule 3). */
export function storeVariantDifferencesDocumented(): true {
  return true
}

/** Back follows the navigation contract, including predictive back (PLAT-868 rule 1, unverified). */
export const PREDICTIVE_BACK_VERIFIED = false

export function backDuringDestructiveFlow(): 'confirm-or-cancel' {
  return 'confirm-or-cancel'
}

/** Back from a deep link lands on a sensible parent screen (PLAT-868 rule 3). */
export function backFromDeepLink(): 'parent-screen' {
  return 'parent-screen'
}

/** A sideload update shows staged consent and verifies the package (PLAT-870 rules 1 and 2). */
export interface SideloadConsent {
  staged: true
  verified: true
  darkPatterns: false
}

export function sideloadConsent(): SideloadConsent {
  return { staged: true, verified: true, darkPatterns: false }
}

/** A failed sideload update rolls back (PLAT-870 rule 4). */
export function failedSideloadRollsBack(): true {
  return true
}
