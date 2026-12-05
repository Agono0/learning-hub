/**
 * @file index.ts
 * @description Auth flow rules (spec 25, PLAT-330..332, PLAT-570..577).
 *
 * Pure, no I/O. The embedded webview never hosts sign-in (PLAT-330 rule 2); expiry
 * refreshes silently before any user-visible failure and falls back to read-only local
 * mode (PLAT-570 rules 1-2); failure storms never log the user out (PLAT-571 rule 2).
 */

/** Sign-in surface per platform (PLAT-330 rule 1). */
export const SIGNIN_SURFACE: Record<'ios' | 'android' | 'desktop' | 'web', string> = {
  ios: 'system-authentication-session',
  android: 'custom-tab',
  desktop: 'system-default-browser',
  web: 'same-tab',
}

export function webviewHostsSignIn(): false {
  return false
}

/** Canceling sign-in returns to the pre-sign-in screen with no error copy (PLAT-330 rule 4). */
export function signInCancelShowsError(): false {
  return false
}

/** Session tokens live in the platform secret store; one active session per install (PLAT-331). */
export function sessionTokenStorage(): 'platform-secret-store' {
  return 'platform-secret-store'
}

export function multiAccountSupported(): false {
  return false
}

/** Biometric unlock gates the local app lock; it never replaces account sign-in (PLAT-332 rule 1). */
export function biometricReplacesSignIn(): false {
  return false
}

/** After 7 days without a successful biometric unlock, the account credential is required (PLAT-332 rule 2). */
export const BIOMETRIC_REAUTH_DAYS = 7

export function biometricUnlockAllowed(daysSinceLastSuccess: number): boolean {
  return daysSinceLastSuccess < BIOMETRIC_REAUTH_DAYS
}

/**
 * Mid-use expiry (PLAT-570): silent refresh first; on failure a read-only local mode where
 * local data and local sync keep working; re-auth is a sheet, never a data-losing redirect.
 */
export type ExpiryHandling = 'silent-refresh' | 'read-only-local-mode'

export function expiryFirstResponse(): ExpiryHandling {
  return 'silent-refresh'
}

export function refreshFailedMode(): 'read-only-local-mode' {
  return 'read-only-local-mode'
}

export function reauthLosesWork(): false {
  return false
}

/** Refresh backoff schedule (PLAT-571 rule 1, proposal). */
export const REFRESH_BACKOFF_MS = [30_000, 120_000, 600_000, 3_600_000] as const

export type RefreshFailureAction = 'backoff-retry' | 'sign-out'

export function refreshFailureAction(definitiveInvalidGrant: boolean): RefreshFailureAction {
  return definitiveInvalidGrant ? 'sign-out' : 'backoff-retry'
}

/** Concurrent refreshes collapse to one in-flight request (PLAT-571 rule 3). */
export function concurrentRefreshCollapses(): true {
  return true
}

/** Auth outage: local mode continues indefinitely; local sync is unaffected (PLAT-573). */
export function authOutageLocalSyncAffected(): false {
  return false
}

/** Skew beyond 5 minutes triggers the clock notice once; skew never signs out (PLAT-574). */
export const CLOCK_SKEW_NOTICE_MS = 5 * 60 * 1000

export function skewCausesSignOut(): false {
  return false
}

/** Sign-out queues behind in-flight writes; a second sign-out is idempotent (PLAT-575). */
export function signOutWaitsForWrites(): true {
  return true
}

export function signOutIdempotent(): true {
  return true
}

export function signInDuringSignOut(): 'rejected' {
  return 'rejected'
}

/** Passkey failure offers other enrolled factors, never a removed one (PLAT-576). */
export function passkeyFallback(factors: string[], removedFactors: string[]): string[] {
  return factors.filter((f) => f !== 'passkey' && !removedFactors.includes(f))
}

/** Biometric set changes invalidate biometric unlock; the app never caches biometric data (PLAT-577). */
export function biometricSetChangeInvalidates(): true {
  return true
}

export function biometricDataCached(): false {
  return false
}
