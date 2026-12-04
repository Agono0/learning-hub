/**
 * @file index.ts
 * @description OS upgrade revalidation, permission grants and permission education rules
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * (spec 25, PLAT-498..500, PLAT-731, PLAT-734..737, PLAT-854, PLAT-856, PLAT-857).
 *
 * Pure, no I/O. An OS upgrade is the event that quietly takes capability away, so the first launch
 * after one revalidates what the app was granted (PLAT-498 rule 1, PLAT-499 rule 1, PLAT-500
 * rule 1). Permission state is per device and never syncs (PLAT-736 rule 1).
 */

/** What the first launch after an iOS upgrade revalidates (PLAT-498 rule 1). */
export const IOS_UPGRADE_REVALIDATION = ['local-network', 'notifications'] as const
export type IosRevalidationTarget = (typeof IOS_UPGRADE_REVALIDATION)[number]

/** Whether post-upgrade permission loss is verified per iOS version (PLAT-498 rule 1). */
export const IOS_UPGRADE_RESETS_VERIFIED = false

/**
 * A lapsed local-network permission pauses discovery and shows the education banner instead of
 * failing silently (PLAT-498 rule 2).
 */
export function lapsedLocalNetworkOutcome(): 'paused-with-banner' {
  return 'paused-with-banner'
}

/** Keychain items survive an upgrade through the chosen accessibility attributes (PLAT-498 r3). */
export function keychainSurvivesUpgrade(): true {
  return true
}

/** What the first launch after an Android OTA re-reads (PLAT-499 rule 1). */
export const ANDROID_OTA_REVALIDATION = ['battery-exemption', 'notifications'] as const
export type AndroidRevalidationTarget = (typeof ANDROID_OTA_REVALIDATION)[number]

/**
 * An OEM OTA that changes background limits re-runs the discovery smoke test silently and logs
 * the result (PLAT-499 rule 2).
 */
export function otaDiscoverySmoke(): { rerun: true; logged: true } {
  return { rerun: true, logged: true }
}

/** Work profile and dual-app states revalidate after an OTA (PLAT-499 rule 3). */
export function workProfileRevalidates(): true {
  return true
}

/** What the first launch after a Linux distro upgrade re-probes (PLAT-500 rule 1). */
export const LINUX_UPGRADE_REPROBE = ['portals', 'theme-engines', 'secret-service'] as const
export type LinuxReprobeTarget = (typeof LINUX_UPGRADE_REPROBE)[number]

/**
 * A missing secret service after an upgrade falls back to the documented storage and tells the
 * user once (PLAT-500 rule 2).
 */
export function missingSecretServiceOutcome(): { fallback: 'documented'; notify: 'once' } {
  return { fallback: 'documented', notify: 'once' }
}

/** Install-format survival differences are documented rather than assumed (PLAT-500 rule 3). */
export function installFormatSurvivalDocumented(): true {
  return true
}

/** A grant that is limited rather than full (PLAT-731). */
export type GrantScope = 'full' | 'limited' | 'denied'

/**
 * A limited grant adapts copy and scope, and the app never nags for the full grant more than once
 * per version (PLAT-731 rules 1 and 2).
 */
export interface LimitedGrantPlan {
  scope: GrantScope
  adaptCopy: boolean
  nagBudget: number
}

export function limitedGrantPlan(scope: GrantScope): LimitedGrantPlan {
  return { scope, adaptCopy: scope === 'limited', nagBudget: scope === 'limited' ? 1 : 0 }
}

/** An upgrade prompt from limited to full appears only at the moment of need (PLAT-731 rule 4). */
export function upgradePromptAllowed(scope: GrantScope, featureNeedsFullNow: boolean): boolean {
  return scope === 'limited' && featureNeedsFullNow === true
}

/** Special access permissions Android asks for through settings deep links (PLAT-734 rule 1). */
export const ANDROID_SPECIAL_ACCESS = ['exact-alarms', 'battery-exemption', 'overlay'] as const
export type AndroidSpecialAccess = (typeof ANDROID_SPECIAL_ACCESS)[number]

/**
 * A denied special access keeps the app working with reduced capability (PLAT-734 rule 2), and a
 * revocation is detected like any other grant change (rule 4).
 */
export function specialAccessPlan(granted: boolean): {
  deepLinkExplanation: true
  capability: 'full' | 'reduced'
} {
  return { deepLinkExplanation: true, capability: granted ? 'full' : 'reduced' }
}

/** Education names the concrete feature and the exact data used (PLAT-735 rule 1). */
export interface PermissionEducation {
  feature: string
  dataUsed: readonly string[]
  skippable: true
}

export function permissionEducation(
  feature: string,
  dataUsed: readonly string[],
): PermissionEducation {
  return { feature, dataUsed, skippable: true }
}

/** Education appears once per permission per install unless the user asks (PLAT-735 rule 2). */
export function educationShowsOnce(alreadyShown: boolean, userAsked: boolean): boolean {
  return userAsked === true || alreadyShown === false
}

/** Education never blocks unrelated features (PLAT-735 rule 4). */
export function educationBlocksUnrelated(): false {
  return false
}

/**
 * Permission state never syncs between devices; each device asks locally and feature availability
 * reflects only the local grants (PLAT-736 rules 1 and 2).
 */
export function permissionsSyncAcrossDevices(): false {
  return false
}

/** Settings name which features are limited on this device and why (PLAT-736 rule 3). */
export function limitedFeaturesListed(): true {
  return true
}

/**
 * A denied permission pauses only the data class it gates; the rest of sync continues (PLAT-736
 * rule 4).
 */
export function syncPauseScope(denied: GrantScope): 'none' | 'gated-class-only' {
  return denied === 'denied' ? 'gated-class-only' : 'none'
}

/** Every permission documents purpose, prompts, denial impact and revocation (PLAT-737 rule 1). */
export interface PermissionMatrixRow {
  permission: string
  purpose: string
  prompts: readonly string[]
  denialImpact: string
  revocation: string
}

export function permissionMatrixRow(row: PermissionMatrixRow): PermissionMatrixRow {
  return row
}

/** A matrix row is complete only when every field is filled (PLAT-737 rule 1). */
export function permissionMatrixRowComplete(row: PermissionMatrixRow): boolean {
  return (
    row.permission.trim().length > 0 &&
    row.purpose.trim().length > 0 &&
    row.prompts.length > 0 &&
    row.denialImpact.trim().length > 0 &&
    row.revocation.trim().length > 0
  )
}

/** Matrix review is part of every release checklist (PLAT-737 rule 3). */
export function matrixReviewInReleaseChecklist(): true {
  return true
}

/** A discrepancy between the matrix and real behavior blocks release (PLAT-737 rule 4). */
export function matrixDiscrepancyBlocksRelease(discrepancy: boolean): boolean {
  return discrepancy === true
}

/**
 * Upgrade communication publishes known issues per OS release, cites tested versions and respects
 * the notice-fatigue rules (PLAT-854 rules 1 to 3).
 */
export interface UpgradeCommunication {
  knownIssues: readonly string[]
  testedVersions: readonly string[]
  fatigueBudget: number
}

export function upgradeCommunication(
  knownIssues: readonly string[],
  testedVersions: readonly string[],
): UpgradeCommunication {
  return { knownIssues, testedVersions, fatigueBudget: 1 }
}

/** A known issue records against the Windows update id it came from (PLAT-856 rule 2). */
export function windowsUpdateIssue(
  updateId: string,
  issue: string,
): {
  updateId: string
  issue: string
} {
  return { updateId, issue }
}

/** Deferral guidance for managed devices documents per policy rules (PLAT-856 rule 3). */
export function managedDeferralGuidanceDocumented(): true {
  return true
}

/** Upgrade metrics record survival per area so a regression is visible (PLAT-857). */
export function upgradeSurvivalRecord(
  area: string,
  survived: boolean,
): {
  area: string
  survived: boolean
} {
  return { area, survived }
}
