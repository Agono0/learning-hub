/**
 * @file index.ts
 * @description Passkey and WebAuthn platform rules (spec 25, PLAT-390..392, PLAT-778..784).
 *
 * Pure, no I/O. Whether the account system adopts passkeys is the account lane's call; these
 * rules pin the platform behavior if it does. The embedded webview never polyfills WebAuthn; it
 * delegates to the platform bridge or the system browser (PLAT-390 rule 2). Keys stay in
 * platform stores; the app treats the store as opaque and never asks where a passkey lives
 * (PLAT-391 rule 3).
 */

/** The authenticator surface per platform (PLAT-390 rule 1). */
export type PasskeySurface =
  'system-sheet' | 'credential-manager' | 'webauthn-bridge' | 'system-browser'

export function passkeySurface(
  platform: 'ios' | 'macos' | 'android' | 'desktop' | 'web',
): PasskeySurface {
  switch (platform) {
    case 'ios':
    case 'macos':
      return 'system-sheet'
    case 'android':
      return 'credential-manager'
    case 'desktop':
      return 'webauthn-bridge'
    default:
      return 'system-browser'
  }
}

/** Whether the webview may polyfill WebAuthn itself (PLAT-390 rule 2): never. */
export function webviewPolyfillAllowed(): false {
  return false
}

/**
 * Sign-in failure fallback: back to the existing method, with no lockout escalation
 * (PLAT-390 rule 3).
 */
export function passkeySignInFailure(): 'fallback-existing-method' {
  return 'fallback-existing-method'
}

/** Sync expectation copy (PLAT-391): platform-synced passkeys sync without the app (rule 1). */
export function passkeySyncExpectation(
  syncedByPlatform: boolean,
): 'syncs-via-platform' | 'device-bound' {
  return syncedByPlatform ? 'syncs-via-platform' : 'device-bound'
}

/**
 * Security key failures (PLAT-392 rule 2, PLAT-779 rule 1): an absent key or a timeout shows a
 * named retry state; after three failures the fallback sign-in is offered.
 */
export const SECURITY_KEY_MAX_ATTEMPTS = 3

export type SecurityKeyState = 'retry-named' | 'offer-fallback'

export function securityKeyFailure(consecutiveFailures: number): SecurityKeyState {
  return consecutiveFailures >= SECURITY_KEY_MAX_ATTEMPTS ? 'offer-fallback' : 'retry-named'
}

/** A hardware key is never the only factor on an account (PLAT-392 rule 4). */
export function securityKeyEnrollmentAllowed(hasExistingSignInMethod: boolean): boolean {
  return hasExistingSignInMethod
}

/** Key revocation requires a second factor (PLAT-779 rule 4). */
export function keyRevocationNeedsSecondFactor(): true {
  return true
}

/**
 * Ceremony interruption (PLAT-780): cancels cleanly with no partial state (rule 1), retries
 * start fresh (rule 2), and interruption during sign-in falls back to the previous method
 * (rule 3).
 */
export type CeremonyInterruptionOutcome = 'cancel-clean' | 'fallback-previous-method'

export function ceremonyInterrupted(stage: 'enrollment' | 'sign-in'): CeremonyInterruptionOutcome {
  return stage === 'sign-in' ? 'fallback-previous-method' : 'cancel-clean'
}

export function ceremonyResumeAllowed(): false {
  return false
}

/**
 * Recovery (PLAT-781): email and recovery codes exist (rule 1), codes generate at passkey setup
 * with a save confirmation (rule 2), so total device loss never means permanent lockout.
 */
export function recoverySetupRequiresSaveConfirmation(): true {
  return true
}

/**
 * Missing passkey on a device offers security key or recovery paths (PLAT-778 rule 2); the UI
 * never implies a passkey exists where it does not (rule 3).
 */
export type MissingPasskeyFallback = 'security-key' | 'recovery'

export function missingPasskeyFallbacks(
  securityKeyRegistered: boolean,
): readonly MissingPasskeyFallback[] {
  return securityKeyRegistered ? ['security-key', 'recovery'] : ['recovery']
}

/**
 * Conditional UI (autofill passkeys) support detects at runtime, never assumed (PLAT-782 rule
 * 2); unsupported platforms fall back to password or security key flows (rule 3).
 */
export function conditionalUiAvailable(detected: boolean): boolean {
  return detected === true
}

/** Unlock passkeys are device-bound and never sync (PLAT-783 rule 3). */
export function unlockPasskeySyncs(): false {
  return false
}
