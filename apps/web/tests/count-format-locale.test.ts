/**
 * A count is formatted in the locale the caller passes (#numbers check).
 *
 * `lib/count-format` takes the reader's locale as an argument because a count can be rendered for
 * someone other than the reader whose setting is loaded. The numerals still come from the reader's
 * own preference, the same way `formatAppNumber` resolves them. `scripts/check-number-formatting`
 * forbids a direct `Intl.NumberFormat` in that module, so this test is the proof that the change
 * did not quietly swap the caller's locale for the ambient one.
 */
import { describe, expect, it } from 'vitest'
import { formatCount } from '../src/lib/count-format'
import { currentLocale } from '../src/lib/format'

describe('formatCount', () => {
  it('formats in the locale it is given, not the ambient one', () => {
    // The store's default locale in this environment is English, so an ambient read would render
    // every one of these the English way. German grouping proves the argument is the one used.
    expect(currentLocale()).toBe('en')
    expect(formatCount('de-DE', 1234)).toBe('1.234')
    expect(formatCount('en', 1234)).toBe('1,234')
    expect(formatCount(undefined, 1234)).toBe(formatCount(currentLocale(), 1234))
  })

  it('takes its numerals from the reader, through the app formatter', () => {
    // A quantity follows the reader's preference (spec 13.11): the app formatter is what applies it,
    // and reaching for `Intl.NumberFormat` directly is what `check:numbers` forbids here.
    expect(formatCount('ar-EG', 1234)).toBe('١٬٢٣٤')
  })

  it('keeps the count param rule: a non-finite count is zero', () => {
    expect(formatCount('en', Number.NaN)).toBe('0')
    expect(formatCount('en', -3.7)).toBe('-3')
  })
})
