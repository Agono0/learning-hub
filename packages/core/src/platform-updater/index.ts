/**
 * @file index.ts
 * @description Update rules (spec 25, PLAT-120..128, PLAT-586..593).
 *
 * Pure, no I/O. Every artifact verifies twice: a minisign-signed manifest plus per-file
 * sha256 (PLAT-121), updates apply into an inactive A/B slot so a bad update can never
 * brick the install (PLAT-122), and an update never applies mid-session (PLAT-124 rule 1).
 */

/** Named update channels; switching channels is an explicit user action (PLAT-120 rule 4). */
export const UPDATE_CHANNELS = ['stable', 'nightly'] as const
export type UpdateChannel = (typeof UPDATE_CHANNELS)[number]

/** Hash algorithm for all artifacts (PLAT-121 rule 5). */
export function updateHashAlgorithm(): 'sha256' {
  return 'sha256'
}

/** A signature or hash failure aborts the whole update and keeps the current version (PLAT-121 rule 3). */
export type VerificationOutcome = 'apply' | 'abort-keep-current'

export function verificationOutcome(
  manifestSignatureOk: boolean,
  fileHashesOk: boolean,
): VerificationOutcome {
  return manifestSignatureOk && fileHashesOk ? 'apply' : 'abort-keep-current'
}

/** A signature failure never retries with the same artifact (PLAT-587 rule 1). */
export function signatureRetryAllowed(): false {
  return false
}

/** A/B slots: downloads land inactive; promotion flips the pointer atomically (PLAT-122 rules 1-2). */
export type SlotId = 'a' | 'b'

export function otherSlot(slot: SlotId): SlotId {
  return slot === 'a' ? 'b' : 'a'
}

/**
 * Boot reconciliation (PLAT-122 rules 3-4): an unconfirmed new slot rolls back to the
 * previous one on the next boot.
 */
export function bootReconcile(
  activeSlot: SlotId,
  previousSlot: SlotId,
  bootConfirmed: boolean,
): SlotId {
  return bootConfirmed ? activeSlot : previousSlot
}

/** The apply step gates on live sessions; downloads may continue (PLAT-124 rules 1-2). */
export function canApplyUpdate(sessionActive: boolean): boolean {
  return !sessionActive
}

export function downloadAllowedDuringSession(): true {
  return true
}

/** A queued apply runs at session end without a second download (PLAT-124 rule 3). */
export function queuedApplyNeedsSecondDownload(): false {
  return false
}

/** A missing APK variant for the device ABI is a named failure, never a wrong-ABI install (PLAT-125 rule 2). */
export type ApkSelection = { kind: 'variant'; abi: string } | { kind: 'named-failure' }

export function selectApkVariant(deviceAbi: string, availableAbis: string[]): ApkSelection {
  return availableAbis.includes(deviceAbi)
    ? { kind: 'variant', abi: deviceAbi }
    : { kind: 'named-failure' }
}

/** Update checks run on launch plus every 24 hours, never per keystroke (PLAT-125 rule 4, proposal). */
export const UPDATE_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000

/** The ready notification re-sends at most once per version (PLAT-126 rule 2). */
export function readyNotificationAllowed(
  version: string,
  lastNotifiedVersion: string | null,
): boolean {
  return version !== lastNotifiedVersion
}

/** Named update failure states (PLAT-128 rule 1). */
export const UPDATE_FAILURES = [
  'pointer-fetch-failed',
  'manifest-invalid',
  'signature-invalid',
  'hash-mismatch',
  'download-interrupted',
  'apply-refused-session-active',
  'boot-unconfirmed-rolled-back',
] as const
export type UpdateFailure = (typeof UPDATE_FAILURES)[number]

/** Repeated failures pause auto-retry after this many in a row (PLAT-128 rule 4, proposal). */
export const FAILURE_PAUSE_THRESHOLD = 3

export function autoRetryPaused(consecutiveFailures: number): boolean {
  return consecutiveFailures >= FAILURE_PAUSE_THRESHOLD
}

/** Update failures never lose user data; the database and settings live outside the slots (PLAT-128 rule 5). */
export function failureLosesUserData(): false {
  return false
}

/** Corrupted downloads discard and re-fetch once, then surface an error (PLAT-586 rule 2). */
export type CorruptDownloadAction = 'refetch' | 'error'

export function corruptDownloadAction(refetchCount: number): CorruptDownloadAction {
  return refetchCount < 1 ? 'refetch' : 'error'
}

/** Metered connections defer background downloads (PLAT-586 rule 4). */
export function backgroundDownloadAllowed(metered: boolean): boolean {
  return !metered
}

/** Security updates escalate after the deferral window (PLAT-588 rule 2, proposal 7 days). */
export const SECURITY_DEFERRAL_WINDOW_DAYS = 7

export function deferralAllowed(
  kind: 'regular' | 'security',
  deferralAgeDays: number,
  enterpriseDisables: boolean,
): boolean {
  if (enterpriseDisables) return false
  if (kind === 'regular') return true
  return deferralAgeDays < SECURITY_DEFERRAL_WINDOW_DAYS
}

/** Offline checks fail silently and retry on reconnect; offline never downgrades (PLAT-589). */
export type OfflineCheck = 'fail-silently'

export function offlineCheckOutcome(): OfflineCheck {
  return 'fail-silently'
}

export function offlineDowngradeAllowed(): false {
  return false
}

/** A failed delta falls back to the full download automatically (PLAT-590 rule 1). */
export type DeltaOutcome = 'applied' | 'full-download-fallback'

export function deltaOutcome(deltaApplies: boolean): DeltaOutcome {
  return deltaApplies ? 'applied' : 'full-download-fallback'
}

/** Forced updates apply only to critical security fixes, at a safe point, explained plainly (PLAT-592). */
export function forcedUpdateAllowed(kind: 'regular' | 'critical-security'): boolean {
  return kind === 'critical-security'
}

export function forcedInstallPoint(): 'safe-point' {
  return 'safe-point'
}

/** Clients pin expected signing keys; unexpected keys fail verification (PLAT-593 rule 3). */
export function signingKeyAccepted(keyId: string, pinnedKeyIds: string[]): boolean {
  return pinnedKeyIds.includes(keyId)
}
