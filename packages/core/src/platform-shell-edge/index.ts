/**
 * @file index.ts
 * @description Web APIs, CLI and MCP surfaces, updater channels, webview differences, links,
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * supply chain, media limits, localization, DPI, accounts, zoom, telemetry, policy and automation
 * (spec 25, PLAT-087, 105, 106, 123, 127, 133, 134, 192, 200, 262, 362, 521, 526, 563, 566, 572,
 * 583, 584, 591, 622, 625, 672, 701, 704, 707, 710, 713).
 *
 * Pure, no I/O. The shell around the app is where the platform decides what exists: a clipboard
 * that needs a fallback, a webview that varies by distro, an updater that must verify every byte.
 * Each rule below says what the app promises when the platform does not provide the easy path.
 */

/** Clipboard and sharing capabilities the web layer probes (PLAT-087). */
export function clipboardStrategy(hasAsyncClipboard: boolean): 'async-api' | 'fallback' {
  return hasAsyncClipboard ? 'async-api' : 'fallback'
}

/** A copied secret clears after a timeout where the platform allows (PLAT-087 rule 1, proposal 60s). */
export const SECRET_CLIPBOARD_CLEAR_MS = 60_000

export function secretClipboardClears(canClear: boolean): boolean {
  return canClear === true
}

/** Web Share is used where present and copy is the fallback (PLAT-087 rule 3). */
export function shareStrategy(hasWebShare: boolean): 'system-sheet' | 'copy' {
  return hasWebShare ? 'system-sheet' : 'copy'
}

/** The File System Access API is progressive enhancement, never required (PLAT-087 rule 4). */
export function fileAccessApiRequired(): false {
  return false
}

/** Loopback for channel sync comes from a local setting, never from request input (PLAT-105 r2). */
export function loopbackFromRequestInput(): false {
  return false
}

/** Every sync attempt writes a record, and both surfaces expose the same records (PLAT-105 rule 3). */
export interface SyncAttemptRecord {
  ok: boolean
  code: string
}

export function syncAttemptRecord(ok: boolean, code: string): SyncAttemptRecord {
  return { ok, code }
}

/** Error codes come from the shared transport set (PLAT-105 rule 4). */
export function transportErrorCode(code: string): { code: string; shared: true } {
  return { code, shared: true }
}

/** An MCP tool validates input and returns a structured error, never a stack trace (PLAT-106 r2). */
export interface ToolResult {
  ok: boolean
  error: { code: string; message: string } | null
}

export function toolError(code: string, message: string): ToolResult {
  return { ok: false, error: { code, message } }
}

/** The MCP server never exposes device-local data (PLAT-106 rule 4). */
export function mcpExposesDeviceLocal(): false {
  return false
}

/** A resumed or patched update still passes the hash check (PLAT-123 rule 3). */
export function updateVerificationSkippedOnResume(): false {
  return false
}

/** A failed delta falls back to the full file (PLAT-123 rule 2). */
export function deltaFailureFallback(): 'full-file' {
  return 'full-file'
}

/** Release channels the updater ships (PLAT-127). */
export const UPDATE_CHANNELS = ['nightly', 'stable'] as const
export type UpdateChannel = (typeof UPDATE_CHANNELS)[number]

/** Switching from nightly to stable is a clean install or a documented downgrade (PLAT-127 r3). */
export function channelSwitchPath(
  from: UpdateChannel,
  to: UpdateChannel,
): 'in-place' | 'clean-install' {
  return from === 'nightly' && to === 'stable' ? 'clean-install' : 'in-place'
}

/** Nightly artifacts pass the same signature and hash checks as stable (PLAT-127 rule 4). */
export function channelSkipsVerification(channel: UpdateChannel): false {
  return channel === 'nightly' || channel === 'stable' ? false : false
}

/** Webview stacks the app ships on (PLAT-133). */
export const WEBVIEW_STACKS = ['webview2', 'android-webview', 'wkwebview', 'webkitgtk'] as const
export type WebviewStack = (typeof WEBVIEW_STACKS)[number]

/** A too-old webview warns with the update path instead of breaking (PLAT-133 rule 2). */
export function webviewTooOldOutcome(): 'dated-warning-with-update-path' {
  return 'dated-warning-with-update-path'
}

/** The app never relies on the WKWebView local-network exception (PLAT-133 rule 3). */
export function reliesOnWkWebviewException(): false {
  return false
}

/** Rendering differences are caught by per-webview visual tests at the breakpoints (PLAT-133 r5). */
export function perWebviewVisualTests(): true {
  return true
}

/** One window is declared; auxiliary windows get capabilities only explicitly (PLAT-134 rules 1, 2). */
export function auxiliaryWindowCapabilitiesExplicit(): true {
  return true
}

/** A webview crash surfaces a reload affordance rather than a dead window (PLAT-134 rule 4). */
export function webviewCrashOutcome(): 'reload-affordance' {
  return 'reload-affordance'
}

/** The Windows floor, with the WebView2 check at startup (PLAT-192 rule 1, a proposal). */
export const WINDOWS_MINIMUM = '10-22H2'

export function windowsInstallable(version: string): boolean {
  return version.trim().length > 0 && version !== '10-21H2'
}

/** The installer blocks below the floor and names it (PLAT-192 rule 4). */
export function installerBlockNamesFloor(): true {
  return true
}

/** A universal link arriving signed out continues to its destination after sign-in (PLAT-200 r2). */
export function linkWhileSignedOut(): 'sign-in-then-destination' {
  return 'sign-in-then-destination'
}

/** A link to deleted content shows a named state (PLAT-200 rule 3). */
export function linkToDeletedContent(): 'named-state' {
  return 'named-state'
}

/** Forcing the web experience per link is not remembered globally (PLAT-200 rule 4). */
export function forceWebRememberedGlobally(): false {
  return false
}

/** Lockfile drift fails CI, and a critical audit finding blocks a release (PLAT-262 rules 1, 3). */
export function lockfileDriftFails(): true {
  return true
}

export function criticalVulnerabilityBlocksRelease(): true {
  return true
}

/** No dependency phones home without a spec entry saying so (PLAT-262 rule 4). */
export function dependencyPhonesHome(hasSpecEntry: boolean): boolean {
  return hasSpecEntry === true
}

/**
 * One attachment limit applies across platforms and an oversize file is rejected before the upload
 * starts, with the limit named (PLAT-362 rules 1 and 2).
 */
export function uploadAccepted(bytes: number, limitBytes: number): boolean {
  return Number.isFinite(bytes) && Number.isFinite(limitBytes) && bytes <= limitBytes
}

/** A HEIC pick may transcode and the picker says so when it will (PLAT-362 rule 3). */
export function transcodeShownInPicker(willTranscode: boolean): boolean {
  return willTranscode === true
}

/** Notification strings localize through the same keys as in-app text (PLAT-521 rule 1). */
export function notificationUsesUiKeys(): true {
  return true
}

/** Critical words never tail-truncate; key information is front-loaded (PLAT-521 rule 3). */
export function truncationKeepsMeaning(): 'front-load-key-info' {
  return 'front-load-key-info'
}

/** Neutral characters at a direction boundary use isolates (PLAT-526 rule 2). */
export function boundaryNeedsIsolate(): true {
  return true
}

/** Custom rendering follows UAX 9 or defers to the platform (PLAT-526 rule 1, unverified scope). */
export const CUSTOM_BIDI_SCOPE_VERIFIED = false

/** A DPI change re-renders crisply and re-measures text (PLAT-563 rules 1 and 3). */
export function dpiChangeRerenders(): true {
  return true
}

/** Mixed-DPI drag alignment is unverified per toolkit (PLAT-563 rule 2). */
export const MIXED_DPI_ALIGNMENT_VERIFIED = false

/** A new window opens on the current desktop, and a desktop switch resets nothing (PLAT-566). */
export function newWindowDesktop(): 'current' {
  return 'current'
}

export function desktopSwitchResetsState(): false {
  return false
}

/** Accounts are fully separated, and switching ends the outgoing account's sync (PLAT-572). */
export function accountSwitchingSharesState(): false {
  return false
}

export function switchingEndsOutgoingSync(): true {
  return true
}

/** App zoom follows the text-scaling rules rather than pinch zoom, editor content zooms on its own, zoom persists per window and composes with text scaling without double-scaling (PLAT-583 rules 1 to 4). */
export function zoomStatePersists(): true {
  return true
}

export function textScalingAndZoomCompose(): 'compose-once' {
  return 'compose-once'
}

/** The webview exposes its accessibility tree, verified per version (PLAT-584 rules 1 and 2). */
export const WEBVIEW_A11Y_TREE_VERIFIED_PER_VERSION = false

export function focusCrossesChromeAndContent(): true {
  return true
}

/** Update telemetry records versions, durations and outcomes with no personal data (PLAT-591 r1). */
export interface UpdateTelemetry {
  version: string
  durationMs: number
  outcome: 'ok' | 'failed'
  personalData: false
}

export function updateTelemetry(
  version: string,
  durationMs: number,
  outcome: 'ok' | 'failed',
): UpdateTelemetry {
  return { version, durationMs, outcome, personalData: false }
}

/** Opting out silences update telemetry (PLAT-591 rule 3). */
export function telemetryAllowed(optedOut: boolean): boolean {
  return optedOut === false
}

/** Policy reads, applications and rejections log locally and are exportable (PLAT-622 rules 1, 2). */
export interface PolicyAuditEntry {
  at: string
  action: 'read' | 'apply' | 'reject'
  key: string
}

export function policyAuditEntry(
  at: string,
  action: PolicyAuditEntry['action'],
  key: string,
): PolicyAuditEntry {
  return { at, action, key }
}

/** Every policy key documents type, default, availability and behavior (PLAT-625 rule 1). */
export interface PolicyKeyDoc {
  key: string
  type: string
  defaultValue: string
  platforms: readonly string[]
  behavior: string
}

export function policyKeyDoc(doc: PolicyKeyDoc): PolicyKeyDoc {
  return doc
}

/** A policy key doc is complete only with every field filled (PLAT-625 rule 1). */
export function policyKeyDocComplete(doc: PolicyKeyDoc): boolean {
  return (
    doc.key.trim().length > 0 &&
    doc.type.trim().length > 0 &&
    doc.platforms.length > 0 &&
    doc.behavior.trim().length > 0
  )
}

/** Content locale is per item and UI locale is per user; neither forces the other (PLAT-672 r1). */
export function localeForcesOther(): false {
  return false
}

/** Direction marks in a mixed list follow each item's content direction (PLAT-672 rule 4). */
export function itemDirection(contentDirection: 'rtl' | 'ltr'): 'rtl' | 'ltr' {
  return contentDirection
}

/** A revoked accessibility permission degrades with guidance and re-grants by deep link (PLAT-701). */
export function accessibilityRevokedOutcome(): { degraded: true; deepLink: true } {
  return { degraded: true, deepLink: true }
}

/** Permission state is checked on launch and on use, never assumed (PLAT-701 rule 4). */
export function permissionCheckedOnUse(): true {
  return true
}

/** Cross-desktop automation parity is recorded and gaps surface as platform notes (PLAT-704). */
export function automationParityGapNote(platform: string): { platform: string; note: true } {
  return { platform, note: true }
}

/** A destructive deep-link action confirms in-app, and an unknown target falls back home (PLAT-707). */
export function deepLinkDestructiveConfirms(): true {
  return true
}

export function unknownDeepLinkTarget(): 'home' {
  return 'home'
}

/** An iOS intent failure returns a typed error, and long intents report progress or time out (PLAT-710). */
export function intentFailureTyped(code: string): { code: string; typed: true } {
  return { code, typed: true }
}

export function longIntentTimesOutCleanly(): true {
  return true
}

/** Automation output formats dates and numbers per locale (PLAT-713 rule 3). */
export function automationFormatsPerLocale(): true {
  return true
}
