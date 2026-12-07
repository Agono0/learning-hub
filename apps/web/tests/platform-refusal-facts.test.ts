/**
 * The refusal panel answers with decisions, not with restated rules, so the tests assert them
 * across the cases a person can be in: a payload that disables export, one that is not JSON, a
 * malformed value, a cloud and device that disagree, a managed network, a metered link, Lockdown
 * Mode on and off, a biometric unlock past its limit, a definitive invalid grant, a version code
 * that goes backwards, and an entitlement with no comment.
 */
import { describe, expect, it } from 'vitest'
import { renderMessage } from '@learning-hub/core/i18n/message'
import { createAppTranslator } from '@/lib/app-translator'
import '../src/components/shared-lane-catalogs'
import {
  defaultRefusalCase,
  disabledFeatures,
  parsePayload,
  refusalFacts,
  refusalSummary,
  type RefusalCase,
} from '@/lib/platform-refusal-facts'

const base: RefusalCase = defaultRefusalCase()

/** The reader's language, built the way the panel builds it: the lane is loaded, English is asked for. */
const t = createAppTranslator('en', 'auto')

/** One fact's answer as the panel writes it. */
const value = (input: RefusalCase, key: string): string => {
  const fact = refusalFacts(input).find((entry) => entry.key === key)
  return fact === undefined ? '' : renderMessage(fact.value, t.t)
}

describe('parsePayload', () => {
  it('accepts known keys and drops unknown ones silently', () => {
    const parsed = parsePayload('{"export.disabled": true, "unknown.key": 1}')
    expect(parsed.invalidJson).toBe(false)
    expect(parsed.values['export.disabled']).toBe(true)
    expect(parsed.rejected).toEqual([])
    expect(Object.keys(parsed.values)).toEqual(['export.disabled'])
  })

  it('rejects a value of the wrong type so the last good value stays', () => {
    const parsed = parsePayload('{"export.disabled": "yes"}')
    expect(parsed.rejected).toEqual(['export.disabled'])
    expect(parsed.values['export.disabled']).toBeUndefined()
  })

  it('applies nothing when the payload is not a JSON object', () => {
    expect(parsePayload('not json').invalidJson).toBe(true)
    expect(parsePayload('[]').invalidJson).toBe(true)
    expect(parsePayload('null').invalidJson).toBe(true)
  })

  it('names the features a payload switches off', () => {
    expect(disabledFeatures({ 'export.disabled': true, 'local-sync.disabled': false })).toEqual([
      'export',
    ])
  })
})

describe('refusalFacts: policy', () => {
  it('refuses a disabled feature at the code path and keeps existing data readable', () => {
    const exportFact = value(base, 'feature-export')
    expect(exportFact).toContain('Refused at the code path')
    expect(exportFact).toContain('readable')
    expect(value(base, 'feature-local-sync')).toContain('Allowed')
  })

  it('says nothing is applied when the payload is not JSON', () => {
    expect(value({ ...base, payloadJson: 'not json' }, 'payload')).toBe(
      'Not a JSON object: nothing is applied, and the last good values stay.',
    )
  })

  it('resolves a cloud and device disagreement to the restrictive value and logs it', () => {
    expect(value({ ...base, cloudSwitch: 'on', deviceSwitch: 'off' }, 'conflict')).toContain(
      'the restrictive value',
    )
    expect(value({ ...base, cloudSwitch: 'on', deviceSwitch: 'on' }, 'conflict')).toContain(
      'no conflict',
    )
  })

  it('refuses sync on an unmanaged network but keeps discovery', () => {
    const unmanaged = value(
      { ...base, payloadJson: '{"sync.managed-networks-only": true}', managedNetwork: false },
      'sync',
    )
    expect(unmanaged).toContain('unmanaged-network')
    expect(unmanaged).toContain('discovery refused too')
    const metered = value(
      { ...base, payloadJson: '{"sync.off-on-metered": true}', metered: true },
      'sync',
    )
    expect(metered).toContain('metered-link')
    expect(metered).toContain('discovery still runs')
    expect(value({ ...base, payloadJson: '{}' }, 'sync')).toBe('Sync and discovery both run.')
  })

  it('waits for a sync drain, applies other keys live, and holds an enforced sign-out', () => {
    const timing = value(base, 'timing')
    expect(timing).toContain('after-sync-drain')
    expect(timing).toContain('applies live')
    expect(timing).toContain('next-safe-boundary')
  })

  it('pins a managed channel to stable and refuses a beta build', () => {
    const managed = value(
      { ...base, payloadJson: '{"update.channel": "stable"}', userChannel: 'beta' },
      'managed-update',
    )
    expect(managed).toContain('Effective channel stable')
    expect(managed).toContain('may not install')
    const paused = value({ ...base, payloadJson: '{"update.paused": true}' }, 'managed-update')
    expect(paused).toContain('checks are paused')
  })
})

describe('refusalFacts: lockdown', () => {
  it('maps no flag to standard rather than guessing a hardened mode', () => {
    expect(value(base, 'hardened-mode')).toContain('standard')
  })

  it('maps the iOS flag to Lockdown Mode', () => {
    expect(value({ ...base, iosLockdown: true }, 'hardened-mode')).toContain('ios-lockdown')
  })

  it('keeps the core flows available and disables the feature that needs JIT', () => {
    const lockdown = { ...base, iosLockdown: true }
    expect(value(lockdown, 'core-flows')).toContain('core-notes available')
    const degraded = value(lockdown, 'degraded-features')
    expect(degraded).toContain('study-plan-generation unavailable')
    expect(degraded).toContain('nearby-sync degraded')
  })

  it('explains a degradation at info level and never loses data', () => {
    const explanation = value(base, 'explanation')
    // The sentence names the behaviour in words. The message key is not copy: this panel is a
    // settings page a reader opens, and a key printed in it is the raw-key bug in a developer's
    // sentence (the prerender guard caught it on /settings/policy).
    expect(explanation).toContain("Explained in the reader's own language")
    expect(explanation).not.toContain('platform.lockdown.feature.')
    expect(explanation).toContain('info level')
    expect(explanation).toContain('visible-explanation')
    expect(explanation).toContain('never')
  })

  it('still asks for discovery privileges under a hardened mode', () => {
    expect(value(base, 'discovery-prompts')).toContain('Still asks for its privileges')
  })

  it('revalidates on a mode change and lists the release checks', () => {
    const checks = value({ ...base, iosLockdown: true }, 'release-checks')
    expect(checks).toContain('4 checks')
    expect(checks).toContain('core-flows-on-lockdown-device')
    expect(checks).toContain('revalidates every affected feature')
  })
})

describe('refusalFacts: sign-in', () => {
  it('never hosts sign-in in the webview and shows no error on cancel', () => {
    const surface = value(base, 'signin-surface')
    expect(surface).toContain('same-tab')
    expect(surface).toContain('never hosts sign-in')
    expect(surface).toContain('shows no error')
    expect(value({ ...base, authPlatform: 'ios' }, 'signin-surface')).toContain(
      'system-authentication-session',
    )
  })

  it('requires the account credential after seven days without a biometric unlock', () => {
    expect(value({ ...base, daysSinceBiometric: 6 }, 'biometric')).toContain('allowed')
    expect(value({ ...base, daysSinceBiometric: 7 }, 'biometric')).toContain(
      'the account credential is required',
    )
    expect(value(base, 'biometric')).toContain('never replaces')
  })

  it('refreshes silently and falls back to read-only local mode', () => {
    const expiry = value(base, 'expiry')
    expect(expiry).toContain('silent-refresh')
    expect(expiry).toContain('read-only-local-mode')
    expect(expiry).toContain('never loses work')
  })

  it('backs off on a soft failure and signs out only on a definitive invalid grant', () => {
    expect(value(base, 'refresh')).toContain('backoff-retry')
    expect(value({ ...base, definitiveInvalidGrant: true }, 'refresh')).toContain('sign-out')
    expect(value(base, 'refresh')).toContain('unaffected')
  })

  it('waits for in-flight writes before signing out', () => {
    const signOut = value(base, 'sign-out')
    expect(signOut).toContain('yes')
    expect(signOut).toContain('idempotent')
    expect(signOut).toContain('rejected')
  })

  it('offers other enrolled factors and never a removed one', () => {
    expect(value(base, 'passkey-fallback')).toContain('totp')
    expect(value(base, 'passkey-fallback')).not.toContain('recovery-code,')
  })
})

describe('refusalFacts: signing', () => {
  it('refuses a version code that does not increase', () => {
    expect(value(base, 'version-code')).toContain('Accepted')
    expect(
      value({ ...base, versionCodeCandidate: 41, previousMaxVersionCode: 41 }, 'version-code'),
    ).toContain('never goes backwards')
  })

  it('refuses an entitlement with no justification', () => {
    expect(value({ ...base, entitlementComment: '   ' }, 'entitlement')).toBe(
      'Refused: every entitlement carries a justification comment.',
    )
    expect(value(base, 'entitlement')).toContain('Accepted')
  })

  it('says what never reaches a user', () => {
    const distribution = value(base, 'distribution')
    expect(distribution).toContain('never do, betas included')
    expect(distribution).toContain('out of scope for v1')
    expect(distribution).toContain('fails the release')
    expect(distribution).toContain('appimage plus deb')
  })
})

describe('refusalSummary', () => {
  it('carries every line with the rule that produced it, and no duplicate keys', () => {
    const summary = refusalSummary(base, t.t)
    const facts = refusalFacts(base)
    for (const fact of facts) {
      expect(summary).toContain(
        `${renderMessage(fact.label, t.t)}: ${renderMessage(fact.value, t.t)}`,
      )
      expect(renderMessage(fact.value, t.t).trim()).not.toBe('')
      expect(fact.rule.trim()).not.toBe('')
    }
    const keys = facts.map((fact) => fact.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})
