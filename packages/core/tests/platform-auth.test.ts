import { describe, expect, it } from 'vitest'
import {
  BIOMETRIC_REAUTH_DAYS,
  CLOCK_SKEW_NOTICE_MS,
  REFRESH_BACKOFF_MS,
  SIGNIN_SURFACE,
  authOutageLocalSyncAffected,
  biometricDataCached,
  biometricReplacesSignIn,
  biometricSetChangeInvalidates,
  biometricUnlockAllowed,
  concurrentRefreshCollapses,
  expiryFirstResponse,
  multiAccountSupported,
  passkeyFallback,
  reauthLosesWork,
  refreshFailedMode,
  refreshFailureAction,
  sessionTokenStorage,
  signInCancelShowsError,
  signInDuringSignOut,
  signOutIdempotent,
  signOutWaitsForWrites,
  skewCausesSignOut,
  webviewHostsSignIn,
} from '../src/platform-auth'

describe('sign-in surfaces and sessions', () => {
  it('uses the platform sign-in surface, never the webview (PLAT-330)', () => {
    expect(SIGNIN_SURFACE.ios).toBe('system-authentication-session')
    expect(SIGNIN_SURFACE.android).toBe('custom-tab')
    expect(SIGNIN_SURFACE.desktop).toBe('system-default-browser')
    expect(webviewHostsSignIn()).toBe(false)
    expect(signInCancelShowsError()).toBe(false)
  })

  it('stores tokens in the secret store with one session per install (PLAT-331)', () => {
    expect(sessionTokenStorage()).toBe('platform-secret-store')
    expect(multiAccountSupported()).toBe(false)
  })

  it('gates biometric unlock without replacing sign-in (PLAT-332)', () => {
    expect(biometricReplacesSignIn()).toBe(false)
    expect(BIOMETRIC_REAUTH_DAYS).toBe(7)
    expect(biometricUnlockAllowed(6)).toBe(true)
    expect(biometricUnlockAllowed(7)).toBe(false)
  })
})

describe('expiry and refresh storms', () => {
  it('refreshes silently then falls back to read-only local mode (PLAT-570)', () => {
    expect(expiryFirstResponse()).toBe('silent-refresh')
    expect(refreshFailedMode()).toBe('read-only-local-mode')
    expect(reauthLosesWork()).toBe(false)
  })

  it('backs off refresh storms and only signs out on invalid grant (PLAT-571)', () => {
    expect(REFRESH_BACKOFF_MS).toEqual([30000, 120000, 600000, 3600000])
    expect(refreshFailureAction(false)).toBe('backoff-retry')
    expect(refreshFailureAction(true)).toBe('sign-out')
    expect(concurrentRefreshCollapses()).toBe(true)
  })

  it('keeps local sync working through auth outages (PLAT-573)', () => {
    expect(authOutageLocalSyncAffected()).toBe(false)
  })

  it('never signs out on clock skew (PLAT-574)', () => {
    expect(CLOCK_SKEW_NOTICE_MS).toBe(300000)
    expect(skewCausesSignOut()).toBe(false)
  })
})

describe('sign-out races and fallbacks', () => {
  it('queues sign-out behind writes and rejects sign-in mid-sign-out (PLAT-575)', () => {
    expect(signOutWaitsForWrites()).toBe(true)
    expect(signOutIdempotent()).toBe(true)
    expect(signInDuringSignOut()).toBe('rejected')
  })

  it('falls back to enrolled factors only (PLAT-576)', () => {
    expect(passkeyFallback(['passkey', 'password', 'totp'], ['totp'])).toEqual(['password'])
    expect(passkeyFallback(['passkey'], [])).toEqual([])
  })

  it('invalidates biometric unlock on set changes without caching biometric data (PLAT-577)', () => {
    expect(biometricSetChangeInvalidates()).toBe(true)
    expect(biometricDataCached()).toBe(false)
  })
})
