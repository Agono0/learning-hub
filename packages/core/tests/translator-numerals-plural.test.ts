import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { MessageSyntaxError } from '../src/i18n/plural'

// A value interpolated into an Arabic message is bidi-isolated by default (LAN-003 rule 2): the
// isolate keeps a number or a Latin name in its place in the sentence. So every expected string
// below wraps the interpolated number in FSI/PDI, and only the number is wrapped.
const iso = (text: string) => `\u2068${text}\u2069`

const cat = {
  ar: {
    'k.wait':
      '{count, plural, zero {لا شيء} one {عنصر} two {عنصران} few {# عناصر} many {# عنصرًا} other {# عنصر}}',
    'k.plain': 'لديك {count} عنصر',
  },
}

describe('translator numerals reach plural messages', () => {
  it('writes the same digits in a plural as in a plain message, for every preference', () => {
    for (const [numerals, three, big] of [
      ['latn', `${iso('3')} عناصر`, `${iso('1,290')} عنصرًا`],
      ['auto', `${iso('3')} عناصر`, `${iso('1,290')} عنصرًا`],
      ['arab', `${iso('٣')} عناصر`, `${iso('١٬٢٩٠')} عنصرًا`],
    ] as const) {
      const { t } = createTranslator('ar', cat, { numerals })
      expect(t('k.wait', { count: 3 })).toBe(three)
      expect(t('k.wait', { count: 1290 })).toBe(big)
    }
  })

  it('never mixes systems: a plain message and a plural agree under arab', () => {
    const { t } = createTranslator('ar', cat, { numerals: 'arab' })
    expect(t('k.plain', { count: 3 })).toBe(`لديك ${iso('٣')} عنصر`)
    expect(t('k.wait', { count: 3 })).toBe(`${iso('٣')} عناصر`)
  })

  it('refuses a stringified count rather than guessing its category', () => {
    // A pre-formatted string cannot select a plural category, and printing the placeholder instead
    // would hide the caller's mistake behind a message that looks translated (FMT-004 rule 3).
    const { t } = createTranslator('ar', cat, { numerals: 'arab' })
    expect(() => t('k.wait', { count: '2' })).toThrow(MessageSyntaxError)
    expect(() => t('k.wait', { count: '0' })).toThrow(MessageSyntaxError)
  })

  it('grouping: false keeps the chosen digits and writes no separator, so no hybrid is possible', () => {
    for (const [numerals, big] of [
      ['latn', `${iso('1290')} عنصرًا`],
      ['arab', `${iso('١٢٩٠')} عنصرًا`],
    ] as const) {
      const { t } = createTranslator('ar', cat, { numerals, grouping: false })
      expect(t('k.wait', { count: 1290 })).toBe(big)
      expect(t('k.plain', { count: 2026 })).toBe(
        numerals === 'arab' ? `لديك ${iso('٢٠٢٦')} عنصر` : `لديك ${iso('2026')} عنصر`,
      )
    }
  })

  it('without a preference, output is unchanged from before', () => {
    const { t } = createTranslator('ar', cat)
    expect(t('k.wait', { count: 1290 })).toBe(`${iso('1290')} عنصرًا`)
  })
})
