/**
 * @file index.ts
 * @description iOS and iPadOS rules: version support, upgrade waves, beta protocol, capability
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * envelope, Lockdown Mode, background limits, share extension, haptics, notifications and
 * large-screen behavior (spec 25, PLAT-021, PLAT-022, PLAT-191, PLAT-453, PLAT-819..824,
 * PLAT-874..877, PLAT-880, PLAT-881).
 *
 * Pure, no I/O. iOS takes capabilities away more often than it adds them: an OS upgrade can reset
 * a permission, Lockdown Mode narrows the runtime, and a share extension has a memory budget the
 * host app does not. Every rule here states what the app claims and what it does when the claim
 * no longer holds (PLAT-874 rule 1, PLAT-875 rule 3).
 */

/** The minimum iOS version the app installs on (PLAT-191 rule 1, a proposal in the spec). */
export const IOS_MINIMUM_VERSION = 16

/** Whether the app installs at all on a given iOS major version (PLAT-191 rule 1). */
export function iosInstallable(majorVersion: number): boolean {
  return Number.isFinite(majorVersion) && majorVersion >= IOS_MINIMUM_VERSION
}

/**
 * Version gating never replaces capability detection: iOS 17.4 local-network behavior is detected,
 * not gated (PLAT-191 rule 2).
 */
export function versionGateAllowed(): false {
  return false
}

/** TestFlight expiry messaging is distinct from version support (PLAT-191 rule 4). */
export function testFlightExpiryIsSeparate(): true {
  return true
}

/** iPadOS deltas the app records per area (PLAT-453 rule 1). */
export const IPAD_DELTA_AREAS = ['multitasking', 'pointer', 'stage-manager'] as const
export type IpadDeltaArea = (typeof IPAD_DELTA_AREAS)[number]

/**
 * Window-size classes drive layout, never a device idiom check, and a shared code path may not
 * branch on idiom without a recorded reason (PLAT-453 rule 2, PLAT-821 rule 2).
 */
export function layoutDriver(): 'size-class' {
  return 'size-class'
}

/** Whether a shared path may branch on idiom without a recorded reason (PLAT-453 rule 4). */
export function idiomBranchAllowed(hasRecordedReason: boolean): boolean {
  return hasRecordedReason === true
}

/** Local network permission on iPad behaves exactly as on iOS of the same version (PLAT-453 r2). */
export function ipadLocalNetworkMatchesIos(): true {
  return true
}

/**
 * A point release's behavior change records against the platform version records, and education
 * copy updates when Apple changes prompt behavior (PLAT-819 rules 2 and 4).
 */
export interface IosPointReleaseRecord {
  version: string
  behaviorRecorded: true
}

export function iosPointReleaseRecord(version: string): IosPointReleaseRecord {
  return { version, behaviorRecorded: true }
}

/**
 * A new iOS capability is adopted only with a recorded decision, ships gated per rollout rules and
 * triages regressions within a bound (PLAT-820 rules 1, 3 and 4).
 */
export interface AdoptionDecision {
  capability: string
  adopted: boolean
  gatedRollout: true
}

export function iosAdoptionDecision(capability: string, adopted: boolean): AdoptionDecision {
  return { capability, adopted, gatedRollout: true }
}

/** Regression triage bound after a new iOS version, in days (PLAT-820 rule 4, a proposal). */
export const IOS_REGRESSION_TRIAGE_DAYS = 14

/**
 * Mixed-version households keep syncing inside the compatibility window, and support docs update
 * per OS release (PLAT-822 rules 1 and 4).
 */
export function syncCompatibilityWindow(): 'mixed-versions-supported' {
  return 'mixed-versions-supported'
}

export function supportDocsUpdatedPerRelease(): true {
  return true
}

/** A beta finding records the build it came from and escalates when it blocks shipping (PLAT-823). */
export interface BetaBuildFinding {
  build: string
  shipBlocking: boolean
}

export function iosBetaFinding(build: string, shipBlocking: boolean): BetaBuildFinding {
  return { build, shipBlocking }
}

/** A ship-blocking beta finding escalates to the release owner (PLAT-823 rule 3). */
export function betaFindingEscalates(finding: BetaBuildFinding): boolean {
  return finding.shipBlocking === true
}

/** GM verification runs before the public release day (PLAT-823 rule 4). */
export function gmVerifiedBeforeRelease(): true {
  return true
}

/**
 * A removal that touches sync or discovery gets a migration plan, and private API use is
 * forbidden and checked in review (PLAT-824 rules 2 and 3).
 */
export function deprecatedRemovalNeedsPlan(touchesSyncOrDiscovery: boolean): boolean {
  return touchesSyncOrDiscovery === true
}

export function privateApiAllowed(): false {
  return false
}

/** The capability envelope reports what the device really offers (PLAT-874 rules 1 and 3). */
export interface CapabilityEnvelope {
  capability: string
  available: boolean
  perDeviceListsHardcoded: false
}

export function capabilityEnvelope(capability: string, available: boolean): CapabilityEnvelope {
  return { capability, available, perDeviceListsHardcoded: false }
}

/** An unavailable capability hides or explains itself (PLAT-874 rule 2). */
export function unavailableCapabilityOutcome(): 'hidden-or-explained' {
  return 'hidden-or-explained'
}

/** Lockdown Mode is detected and narrows affected features deliberately (PLAT-875 rules 1 and 3). */
export interface LockdownPlan {
  detected: boolean
  degradedFeatures: readonly string[]
  explainsWithoutAlarming: true
}

export function lockdownPlan(detected: boolean, degradedFeatures: readonly string[]): LockdownPlan {
  return {
    detected,
    degradedFeatures: detected ? degradedFeatures : [],
    explainsWithoutAlarming: true,
  }
}

/** A Lockdown state change revalidates the envelope (PLAT-875 rule 4). */
export function lockdownStateChangeRevalidates(): true {
  return true
}

/** Background refresh sets honest expectations rather than promising a cadence (PLAT-876 r3). */
export function backgroundRefreshPromise(): 'no-fixed-cadence' {
  return 'no-fixed-cadence'
}

/**
 * The share extension stays inside its memory budget, hands a large share to the host app and
 * recovers a crash on the next host launch (PLAT-877 rules 1 to 3).
 */
export function shareExtensionHandoff(
  shareBytes: number,
  budgetBytes: number,
): 'process-in-extension' | 'hand-off-to-host' {
  const fits =
    Number.isFinite(shareBytes) && Number.isFinite(budgetBytes) && shareBytes <= budgetBytes
  return fits ? 'process-in-extension' : 'hand-off-to-host'
}

export function shareExtensionRecoversCrash(): true {
  return true
}

/** iOS haptics reuse the shared style names and the shared opt-out (PLAT-021 rules 2 and 4). */
export function hapticsStyleNamesShared(): true {
  return true
}

export function hapticsOptOutKey(): 'user_settings.haptics_enabled' {
  return 'user_settings.haptics_enabled'
}

/** Whether the plugin maps an iOS style, so the web layer sends names only (PLAT-021 rule 3). */
export function iosHapticStyleMapped(style: string): boolean {
  return style.trim().length > 0
}

/** iOS notification features that stay unsupported until designed (PLAT-022 rule 2). */
export const IOS_UNSUPPORTED_NOTIFICATION_FEATURES = ['provisional', 'time-sensitive'] as const
export type IosUnsupportedNotificationFeature =
  (typeof IOS_UNSUPPORTED_NOTIFICATION_FEATURES)[number]

/**
 * The catalog marks a feature unsupported rather than guessing, and denial recovers through the
 * iOS Settings deep link (PLAT-022 rules 2 and 4).
 */
export function iosNotificationFeatureState(feature: string): 'unsupported' | 'supported' {
  return (IOS_UNSUPPORTED_NOTIFICATION_FEATURES as readonly string[]).includes(feature)
    ? 'unsupported'
    : 'supported'
}

export function iosNotificationRecovery(denied: boolean): 'ios-settings-deep-link' | 'none' {
  return denied ? 'ios-settings-deep-link' : 'none'
}

/** Focus-filtered notifications never count as delivered-and-ignored (PLAT-880 rule 3). */
export function focusFilteredCountsAsIgnored(): false {
  return false
}

/**
 * Large screens keep state across multitasking, pointer and keyboard follow the shared rules, and
 * a layout that assumes phone width is a defect (PLAT-881 rules 1 to 3, PLAT-453 rule 4).
 */
export function ipadMultitaskingPreservesState(): true {
  return true
}

export function ipadPointerUsesSharedRules(): true {
  return true
}

export function phoneWidthAssumptionAllowed(): false {
  return false
}
