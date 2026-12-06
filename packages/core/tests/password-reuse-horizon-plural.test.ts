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
