/**
 * The five security policies as workspace settings (spec 15.31 PWC-001, 15.40 SSO,
 * 15.44 sessions, 15.46 IP allow-list, 15.20 two-factor).
 *
 * They are registered in WORKSPACE_SETTINGS as `json` settings with a validator, so the
 * write path and the screen read the same shape and a bad value is refused before it is
 * stored rather than becoming a silent default.
 */
import { describe, expect, it } from 'vitest'
import {
  WORKSPACE_SETTINGS,
  validateSettingValue,
  workspaceSettingDef,
} from '../src/workspace/settings'

const KEYS = [
  'security.twoFactor',
  'security.sso',
  'security.ipAllowlist',
  'security.session',
  'security.passwordPolicy',
]

describe('security policies in the workspace settings registry', () => {
  it('registers all five with a stated effect and a default', () => {
    for (const key of KEYS) {
      const def = workspaceSettingDef(key)
      expect(def, key).not.toBeNull()
      expect(def!.type).toBe('json')
      expect(def!.effect.length).toBeGreaterThan(20)
      expect(def!.default).toBeTypeOf('object')
    }
  })

  it('keeps every registry key unique', () => {
    const keys = WORKSPACE_SETTINGS.map((s) => s.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('accepts its own default', () => {
    for (const key of KEYS) {
      expect(validateSettingValue(key, workspaceSettingDef(key)!.default), key).toBeNull()
    }
  })

  it('refuses a two-factor grace window that is not offered', () => {
    expect(validateSettingValue('security.twoFactor', { required: true, graceDays: 3 })).toMatch(
      /graceDays must be one of 7, 14, 30/,
    )
    expect(validateSettingValue('security.twoFactor', { required: 'yes', graceDays: 7 })).toMatch(
      /required/,
    )
    expect(validateSettingValue('security.twoFactor', null)).toMatch(
      /needs \{ required, graceDays \}/,
    )
  })

  it('refuses an SSO protocol it does not support', () => {
    expect(validateSettingValue('security.sso', { protocol: 'oauth1', active: true })).toMatch(
      /protocol must be one of saml, oidc/,
    )
    expect(validateSettingValue('security.sso', { protocol: 'oidc', active: true })).toBeNull()
  })

  it('refuses an allow-list entry that is not a CIDR address', () => {
    expect(validateSettingValue('security.ipAllowlist', { entries: ['10.0.0.0/8'] })).toBeNull()
    expect(validateSettingValue('security.ipAllowlist', { entries: ['10.0.0.0/33'] })).toMatch(
      /not a CIDR address/,
    )
    expect(validateSettingValue('security.ipAllowlist', { entries: [7] })).toMatch(/CIDR string/)
  })

  it('refuses a session lifetime that is not one of the offered windows', () => {
    expect(validateSettingValue('security.session', { maxAgeHours: 5 })).toMatch(
      /must be one of 0, 8, 24, 168/,
    )
    expect(validateSettingValue('security.session', { maxAgeHours: 24 })).toBeNull()
  })

  it('refuses a password policy with a missing rule or an impossible value', () => {
    expect(
      validateSettingValue('security.passwordPolicy', { minLength: 12, breachCheck: true }),
    ).toMatch(/missing reuseHorizon/)
    expect(
      validateSettingValue('security.passwordPolicy', {
        minLength: 4,
        breachCheck: true,
        reuseHorizon: 5,
      }),
    ).toMatch(/between 8 and 64/)
    expect(
      validateSettingValue('security.passwordPolicy', {
        minLength: 12,
        breachCheck: true,
        reuseHorizon: 5,
      }),
    ).toBeNull()
  })

  it('still refuses a key that is not registered', () => {
    expect(validateSettingValue('security.notAThing', {})).toMatch(/unknown workspace setting/)
  })
})
