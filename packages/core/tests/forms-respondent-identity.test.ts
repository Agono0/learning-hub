/**
 * One response per respondent (ORP-001/ORP-002, spec 14.118): the setting, the
 * identity key, the verdict and the order of the refusals.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ONE_RESPONSE_MODE,
  ONE_RESPONSE_COPY_KEYS,
  identityKey,
  identityKindFor,
  identityVerdict,
  normalizeIdentity,
  parseOneResponseMode,
  refusalOrder,
  secondAttemptPage,
} from '../src/forms'
import { createTranslator } from '../src/i18n'

describe('the setting', () => {
  it('is off by default and reads anything unknown as off', () => {
    expect(DEFAULT_ONE_RESPONSE_MODE).toBe('off')
    expect(parseOneResponseMode(undefined)).toBe('off')
    expect(parseOneResponseMode('once')).toBe('off')
    expect(parseOneResponseMode('ACCOUNT')).toBe('account')
    expect(parseOneResponseMode('email')).toBe('email')
  })

  it('names the strength each mode asks for', () => {
    expect(identityKindFor('off')).toBeNull()
    expect(identityKindFor('account')).toBe('account')
    expect(identityKindFor('email')).toBe('email')
  })
})

describe('the identity', () => {
  it('normalizes an address so a capital letter cannot slip past the limit', () => {
    expect(normalizeIdentity('email', '  Ada@Example.COM ')).toBe('ada@example.com')
  })

  it('stores a hash, never the address itself', () => {
    const key = identityKey('email', 'ada@example.com')
    expect(key).toMatch(/^[0-9a-f]{64}$/)
    expect(key).not.toContain('ada')
    // The same person on a different mode is a different key, so a form that
    // switches strength does not silently match the old identity.
    expect(identityKey('account', 'ada@example.com')).not.toBe(key)
  })
})

describe('the verdict', () => {
  it('accepts everything when the limit is off', () => {
    expect(identityVerdict({ mode: 'off' })).toEqual({ kind: 'accept' })
    expect(identityVerdict({ mode: 'off', alreadyAnswered: true })).toEqual({ kind: 'accept' })
  })

  it('refuses an attempt with no identity rather than accepting it unrecorded', () => {
    expect(identityVerdict({ mode: 'account' })).toEqual({
      kind: 'refuse_identity_required',
      mode: 'account',
    })
  })

  it('refuses the second attempt from the same identity', () => {
    expect(identityVerdict({ mode: 'account', identity: 'u-1', alreadyAnswered: true })).toEqual({
      kind: 'refuse_already_answered',
      mode: 'account',
    })
    expect(identityVerdict({ mode: 'account', identity: 'u-1' })).toEqual({ kind: 'accept' })
  })
})

describe('the refusals', () => {
  it('lets a closed form win over the already-answered fact (rule 4)', () => {
    expect(refusalOrder({ closed: true, alreadyAnswered: true })).toBe('closed')
    expect(refusalOrder({ closed: false, alreadyAnswered: true })).toBe('already_answered')
    expect(refusalOrder({ closed: false, alreadyAnswered: false })).toBeNull()
  })

  it('gives the second attempt a page with the fact and no old answers (rule 2)', () => {
    expect(secondAttemptPage('account')).toEqual({ kind: 'already_answered', mode: 'account' })
  })
})

describe('the copy (ORP-002)', () => {
  it('states the weakness beside the setting, in both locales', () => {
    for (const locale of ['en', 'ar']) {
      const t = createTranslator(locale)
      for (const key of Object.values(ONE_RESPONSE_COPY_KEYS)) {
        expect(t.t(key)).not.toBe(key)
      }
    }
    // The help names what the limit does not stop: a second address.
    const help = createTranslator('en').t(ONE_RESPONSE_COPY_KEYS.help)
    expect(help).toMatch(/second (email )?address|another address|second address/i)
  })
})
