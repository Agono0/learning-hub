import { describe, expect, it } from 'vitest'
import {
  SECURITY_KEY_MAX_ATTEMPTS,
  ceremonyInterrupted,
  ceremonyResumeAllowed,
  conditionalUiAvailable,
  keyRevocationNeedsSecondFactor,
  missingPasskeyFallbacks,
  passkeySignInFailure,
  passkeySurface,
  passkeySyncExpectation,
  recoverySetupRequiresSaveConfirmation,
  securityKeyEnrollmentAllowed,
  securityKeyFailure,
  unlockPasskeySyncs,
  webviewPolyfillAllowed,
} from '../src/platform-passkeys'

describe('surfaces', () => {
  it('uses the platform authenticator per platform (PLAT-390 rule 1)', () => {
    expect(passkeySurface('ios')).toBe('system-sheet')
    expect(passkeySurface('macos')).toBe('system-sheet')
    expect(passkeySurface('android')).toBe('credential-manager')
    expect(passkeySurface('desktop')).toBe('webauthn-bridge')
    expect(passkeySurface('web')).toBe('system-browser')
  })

  it('never polyfills WebAuthn inside the webview (PLAT-390 rule 2)', () => {
    expect(webviewPolyfillAllowed()).toBe(false)
  })

  it('falls back without lockout escalation on sign-in failure (PLAT-390 rule 3)', () => {
    expect(passkeySignInFailure()).toBe('fallback-existing-method')
  })
})

describe('sync and security keys', () => {
  it('states sync expectations honestly (PLAT-391)', () => {
    expect(passkeySyncExpectation(true)).toBe('syncs-via-platform')
    expect(passkeySyncExpectation(false)).toBe('device-bound')
  })

  it('names retries then offers the fallback after three failures (PLAT-392 rule 2)', () => {
    expect(securityKeyFailure(1)).toBe('retry-named')
    expect(securityKeyFailure(SECURITY_KEY_MAX_ATTEMPTS - 1)).toBe('retry-named')
    expect(securityKeyFailure(SECURITY_KEY_MAX_ATTEMPTS)).toBe('offer-fallback')
  })

  it('never lets a hardware key be the only factor and guards revocation (PLAT-392, PLAT-779)', () => {
    expect(securityKeyEnrollmentAllowed(false)).toBe(false)
    expect(securityKeyEnrollmentAllowed(true)).toBe(true)
    expect(keyRevocationNeedsSecondFactor()).toBe(true)
  })
})

describe('ceremonies and recovery', () => {
  it('cancels interrupted ceremonies cleanly and never resumes mid-way (PLAT-780)', () => {
    expect(ceremonyInterrupted('enrollment')).toBe('cancel-clean')
    expect(ceremonyInterrupted('sign-in')).toBe('fallback-previous-method')
    expect(ceremonyResumeAllowed()).toBe(false)
  })

  it('requires a save confirmation for recovery codes at setup (PLAT-781 rule 2)', () => {
    expect(recoverySetupRequiresSaveConfirmation()).toBe(true)
  })

  it('offers security key or recovery for missing passkeys (PLAT-778 rule 2)', () => {
    expect(missingPasskeyFallbacks(true)).toEqual(['security-key', 'recovery'])
    expect(missingPasskeyFallbacks(false)).toEqual(['recovery'])
  })

  it('detects conditional UI at runtime (PLAT-782 rule 2)', () => {
    expect(conditionalUiAvailable(true)).toBe(true)
    expect(conditionalUiAvailable(false)).toBe(false)
  })

  it('never syncs unlock passkeys (PLAT-783 rule 3)', () => {
    expect(unlockPasskeySyncs()).toBe(false)
  })
})
