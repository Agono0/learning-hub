/**
 * The password-reuse refusal names its unit, in the plural Arabic agrees with (#2982).
 *
 * `s39.pw.fail.reuse-horizon` read "Choose a password you have not used in your last {n}." in both
 * languages, so a reader saw "in your last 5." with nothing to say five of what. The unit is
 * passwords, not days: `packages/core/src/admin/password-policy.ts:73` describes the same horizon as
 * "the last N passwords", and the check compares against stored password history, not against ages.
 *
 * The count is now a plural argument, so Arabic agrees with it: 3-10 take كلمات مرور and 11+ take
 * كلمة مرور.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { checkPassword } from '../src/workspace/password-policy'
import { en } from '../src/i18n/catalogs/lanes/s39-settings-states'
import { ar } from '../src/i18n/catalogs/lanes/s39-settings-states.ar'

const { t: arT } = createTranslator('ar', { ar, en })
/** ICU wraps an interpolated number in bidi isolates; the words are what this test is about. */
const plain = (text: string): string => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '')
const { t: enT } = createTranslator('en', { ar, en })

describe('the password-reuse refusal', () => {
  it('names passwords, not a bare count, in Arabic', () => {
    expect(plain(arT('s39.pw.fail.reuse-horizon', { n: 5 }))).toBe(
      'اختر كلمة مرور لم تستخدمها في آخر 5 كلمات مرور.',
    )
  })

  it('agrees with a count of eleven or more', () => {
    expect(plain(arT('s39.pw.fail.reuse-horizon', { n: 15 }))).toBe(
      'اختر كلمة مرور لم تستخدمها في آخر 15 كلمة مرور.',
    )
  })

  it('says it in English too, without the plural hanging on a bare number', () => {
    expect(enT('s39.pw.fail.reuse-horizon', { n: 5 })).toBe(
      'Choose a password you have not used in your last 5 passwords.',
    )
  })

  it('drops the count when there is no history to compare against', () => {
    expect(enT('s39.pw.fail.reuse-horizon', { n: 1 })).toBe(
      'Choose a password you have not used before.',
    )
  })
})

describe('the check that produces the refusal', () => {
  it('hands the screen a key and its params instead of an English sentence', () => {
    const policy = { minLength: 12, breachCheck: true, reuseHorizon: 5 }
    const reused = checkPassword({
      candidate: 'a-long-previous-password',
      policy,
      previousPasswords: ['a-long-previous-password'],
      knownBreached: false,
    })
    expect(reused.ok).toBe(false)
    if (reused.ok) throw new Error('expected a refusal')
    expect(reused.failures[0]).toMatchObject({
      rule: 'reuse-horizon',
      key: 's39.pw.fail.reuse-horizon',
      params: { n: 5 },
    })
    // The English fallback names the unit too, so a caller with no catalog is not left with "5.".
    expect(reused.failures[0]!.message).toContain('last 5 passwords')
  })

  it('does the same for the two neighbouring rules, which had the same defect', () => {
    const short = checkPassword({
      candidate: 'short',
      policy: { minLength: 12, breachCheck: true, reuseHorizon: 0 },
      previousPasswords: [],
      knownBreached: false,
    })
    if (short.ok) throw new Error('expected a refusal')
    expect(short.failures[0]).toMatchObject({
      rule: 'min-length',
      key: 's39.pw.fail.min-length',
      params: { n: 12 },
    })

    const breached = checkPassword({
      candidate: 'a-long-but-breached-password',
      policy: { minLength: 12, breachCheck: true, reuseHorizon: 0 },
      previousPasswords: [],
      knownBreached: true,
    })
    if (breached.ok) throw new Error('expected a refusal')
    expect(breached.failures[0]).toMatchObject({
      rule: 'breach-check',
      key: 's39.pw.fail.breach-check',
    })
  })

  it('every key the check hands out exists in both catalogs', () => {
    for (const key of [
      's39.pw.fail.min-length',
      's39.pw.fail.breach-check',
      's39.pw.fail.reuse-horizon',
    ]) {
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toBeTruthy()
    }
  })
})
