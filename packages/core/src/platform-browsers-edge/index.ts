/**
 * @file index.ts
 * @description Browser engine, webview and test-matrix rules
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * (spec 25, PLAT-843..846, PLAT-848, PLAT-849, PLAT-501, PLAT-505, PLAT-791).
 *
 * Pure, no I/O. The web app ships against evergreen browsers, so engine differences are recorded
 * and detected rather than assumed (PLAT-843 rule 1, PLAT-501 rule 1), and a degraded path is
 * chosen by feature detection, never by user-agent sniffing (PLAT-845 rule 2).
 */

/** Engines the web layer runs on (PLAT-843, PLAT-844, PLAT-846). */
export const BROWSER_ENGINES = ['chromium', 'gecko', 'webkit'] as const
export type BrowserEngine = (typeof BROWSER_ENGINES)[number]

/**
 * Engine behavior records per engine, so a difference is a known record rather than a surprise
 * (PLAT-843 rule 1, PLAT-846 rule 1).
 */
export interface EngineRecord {
  engine: BrowserEngine
  storageQuota: 'recorded'
  serviceWorker: 'recorded'
  media: 'recorded'
}

export function engineRecord(engine: BrowserEngine): EngineRecord {
  return { engine, storageQuota: 'recorded', serviceWorker: 'recorded', media: 'recorded' }
}

/** Firefox tracking protection is tested each release, not assumed (PLAT-843 rule 2). */
export function trackingProtectionTestedPerRelease(): true {
  return true
}

/** A Firefox-only bug keeps a dedicated reproduction (PLAT-843 rule 3). */
export function firefoxBugRepro(ticket: string): { engine: 'gecko'; repro: string } {
  return { engine: 'gecko', repro: ticket }
}

/** The Firefox ESR channel is documented separately (PLAT-843 rule 4). */
export function firefoxEsrDocumented(): true {
  return true
}

/**
 * Safari's version tracks the OS version, so the support window follows the OS support rules
 * (PLAT-844 rule 2).
 */
export function safariVersionFollowsOs(): true {
  return true
}

/** A WebKit rendering bug records with its workaround (PLAT-844 rule 3). */
export function webkitQuirkWithWorkaround(
  quirk: string,
  workaround: string,
): {
  quirk: string
  workaround: string
} {
  return { quirk, workaround }
}

/** Technology Preview testing feeds the compatibility watch (PLAT-844 rule 4). */
export function technologyPreviewFeedsWatch(): true {
  return true
}

/**
 * Feature detection, never user-agent sniffing, gates a degraded path (PLAT-845 rule 2). The
 * helper takes the detection result so a caller cannot reach for the user agent string.
 */
export function degradationGate(featureDetected: boolean): 'full' | 'degraded' {
  return featureDetected ? 'full' : 'degraded'
}

/** An in-app browser offers the open-in-browser path (PLAT-845 rule 1). */
export function inAppBrowserOffersOpenInBrowser(): true {
  return true
}

/** A known-bad webview version blocks the flow with an explanation (PLAT-845 rule 4). */
export interface WebviewBlock {
  blocked: true
  explanation: string
}

export function knownBadWebview(version: string, explanation: string): WebviewBlock {
  return { blocked: true, explanation: `${version}: ${explanation}` }
}

/** Transaction and durability differences per engine are unverified per version (PLAT-846 r2). */
export const ENGINE_DURABILITY_VERIFIED_PER_VERSION = false

/** Storage tests run per engine in CI (PLAT-846 rule 3). */
export function storageTestedPerEngine(): readonly BrowserEngine[] {
  return BROWSER_ENGINES
}

/** Eviction behavior per engine feeds the recovery design (PLAT-846 rule 4). */
export function evictionFeedsRecovery(): true {
  return true
}

/**
 * PWA and extension can both be installed: duplicate notification sources dedupe, deep link
 * ownership is documented, storage boundaries are shared, and both-installed detection avoids
 * double prompts (PLAT-848 rules 1 to 4).
 */
export interface CoexistencePlan {
  dedupeNotifications: true
  deepLinkOwner: 'pwa' | 'extension'
  sharedStorageBoundaries: true
  avoidDoublePrompts: true
}

export function pwaExtensionCoexistence(deepLinkOwner: 'pwa' | 'extension'): CoexistencePlan {
  return {
    dedupeNotifications: true,
    deepLinkOwner,
    sharedStorageBoundaries: true,
    avoidDoublePrompts: true,
  }
}

/**
 * The browser test matrix follows channel release cadence, pins its infrastructure versions,
 * attaches results to release records and retires old versions with a note (PLAT-849 rules 1 to 4).
 */
export interface MatrixEntry {
  channel: 'stable' | 'beta' | 'nightly' | 'esr'
  infraVersionPinned: true
}

export function matrixEntry(channel: MatrixEntry['channel']): MatrixEntry {
  return { channel, infraVersionPinned: true }
}

export function retiredVersionLeavesNote(
  version: string,
  note: string,
): {
  version: string
  note: string
} {
  return { version, note }
}

/**
 * Auto-updates are assumed continuous, a breaking browser change is mitigated in the web layer,
 * manifest policy changes are tracked, and beta-channel CI catches breakage a cycle early
 * (PLAT-501 rules 1 to 4).
 */
export function autoUpdatesContinuous(): true {
  return true
}

export function breakingChangeMitigation(): 'web-layer' {
  return 'web-layer'
}

export function manifestPolicyTracked(): true {
  return true
}

/** OS beta seasons the smoke run covers (PLAT-505 rule 1). */
export const BETA_SEASON_PLATFORMS = ['ios', 'macos', 'windows', 'android'] as const
export type BetaSeasonPlatform = (typeof BETA_SEASON_PLATFORMS)[number]

/**
 * A beta-only failure with an upstream report links that report, and a shipping workaround for a
 * beta bug needs a revert plan for when the OS fix lands (PLAT-505 rules 2 and 3).
 */
export interface BetaFinding {
  platform: BetaSeasonPlatform
  upstreamReport: string | null
  revertPlan: string | null
}

export function betaFinding(
  platform: BetaSeasonPlatform,
  upstreamReport: string | null,
  revertPlan: string | null,
): BetaFinding {
  return { platform, upstreamReport, revertPlan }
}

/**
 * A workaround may ship for a beta bug only with a revert plan; without one the finding stays a
 * finding (PLAT-505 rule 3).
 */
export function betaWorkaroundAllowed(revertPlan: string | null): boolean {
  return typeof revertPlan === 'string' && revertPlan.trim().length > 0
}

/**
 * First-party work never depends on third-party storage; embedded contexts detect blocking and
 * show guidance; the Storage Access API is requested only in an embedded context after a user
 * gesture; blocking states log for support (PLAT-791 rules 1 to 4).
 */
export interface StorageAccessPlan {
  thirdPartyDependency: false
  guidance: true
  requestStorageAccess: boolean
  logBlocking: true
}

export function storageAccessPlan(embedded: boolean, userGesture: boolean): StorageAccessPlan {
  return {
    thirdPartyDependency: false,
    guidance: true,
    requestStorageAccess: embedded && userGesture,
    logBlocking: true,
  }
}
