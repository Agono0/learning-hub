import { describe, expect, it } from 'vitest'
import { westernDigit } from '../src/i18n/arabic-text'
import { DEFAULT_LOCALE, baseLanguage, isSupportedLocale } from '../src/i18n/index'
import { hasMessageBlock, hasPlural } from '../src/i18n/plural'

/**
 * Boundary tests for the locale and digit helpers the translator leans on. These are pure
 * functions with no test of their own; the suites around them pin rendering, not the edges
 * where a region tag, a non-digit or a comma-free brace has to be rejected.
 */
describe('baseLanguage (LAN-001)', () => {
  it('keeps the first subtag and lowercases it', () => {
    expect(baseLanguage('ar-EG')).toBe('ar')
    expect(baseLanguage('EN-us')).toBe('en')
    expect(baseLanguage('zh-Hant-TW')).toBe('zh')
  })

  it('passes a bare tag through unchanged', () => {
    expect(baseLanguage('ar')).toBe('ar')
    expect(baseLanguage('en')).toBe('en')
  })

  it('never throws on a malformed tag, it only shortens it', () => {
    expect(baseLanguage('')).toBe('')
    expect(baseLanguage('x--y')).toBe('x')
    expect(baseLanguage('-ar')).toBe('')
  })
})

describe('isSupportedLocale (LAN-001)', () => {
  it('accepts exactly the shipped locales', () => {
    expect(isSupportedLocale('en')).toBe(true)
    expect(isSupportedLocale('ar')).toBe(true)
    expect(DEFAULT_LOCALE).toBe('en')
  })

  it('rejects a region tag, so callers have to shorten it first', () => {
    expect(isSupportedLocale('ar-EG')).toBe(false)
    expect(isSupportedLocale('en-US')).toBe(false)
  })

  it('is case sensitive rather than guessing', () => {
    expect(isSupportedLocale('EN')).toBe(false)
    expect(isSupportedLocale('Ar')).toBe(false)
    expect(isSupportedLocale('')).toBe(false)
    expect(isSupportedLocale('fr')).toBe(false)
  })
})

describe('westernDigit (FMT-006)', () => {
  it('maps both Arabic-Indic and Persian digit blocks to ASCII', () => {
    expect(westernDigit('٠')).toBe('0')
    expect(westernDigit('٥')).toBe('5')
    expect(westernDigit('٩')).toBe('9')
    expect(westernDigit('۰')).toBe('0')
    expect(westernDigit('۹')).toBe('9')
  })

  it('returns null one code point outside each block', () => {
    expect(westernDigit('٪')).toBeNull() // 0x066A, the percent sign after the Arabic-Indic block
    expect(westernDigit('۔')).toBeNull() // 0x06D4, a full stop before the Persian block
    expect(westernDigit('ۺ')).toBeNull() // 0x06FA, past the end of the Persian block
  })

  it('returns null for ASCII digits rather than echoing them', () => {
    expect(westernDigit('5')).toBeNull()
    expect(westernDigit('')).toBeNull()
    expect(westernDigit('😀')).toBeNull()
  })
})

describe('hasPlural (FMT-004)', () => {
  it('detects an ICU plural arm', () => {
    expect(hasPlural('{count, plural, one {# item} other {# items}}')).toBe(true)
    expect(hasPlural('{ n , plural , one {x} }')).toBe(true)
  })

  it('does not fire on other argument types', () => {
    expect(hasPlural('{count, number}')).toBe(false)
    expect(hasPlural('{name}')).toBe(false)
    expect(hasPlural('{when, date, short}')).toBe(false)
  })

  it('does not fire on the bare word', () => {
    expect(hasPlural('plural')).toBe(false)
    expect(hasPlural('{plural}')).toBe(false)
    expect(hasPlural('')).toBe(false)
  })
})

/**
 * The routing predicate, which is what the translator asks: a template it answers true for is
 * rendered by formatMessage, and one it answers false for by the flat `{name}` path. The bare
 * number form is the case `hasPlural` cannot see, and routing on `hasPlural` alone printed
 * `{used, number}` on screen.
 */
describe('hasMessageBlock (FMT-004)', () => {
  it('fires on every argument the flat path cannot write', () => {
    expect(hasMessageBlock('{count, plural, one {# item} other {# items}}')).toBe(true)
    expect(hasMessageBlock('{g, select, a {x} other {y}}')).toBe(true)
    expect(hasMessageBlock('{n, selectordinal, one {#st} other {#th}}')).toBe(true)
    expect(hasMessageBlock('{count, number}')).toBe(true)
    expect(hasMessageBlock('{n, number, 2}')).toBe(true)
    expect(hasMessageBlock('Storage {used, number} GB of {total, number} GB used')).toBe(true)
  })

  it('does not fire on what the flat path writes correctly', () => {
    expect(hasMessageBlock('{name}')).toBe(false)
    expect(hasMessageBlock('{when, date, short}')).toBe(false)
    expect(hasMessageBlock('{a, numberish}')).toBe(false)
    expect(hasMessageBlock('plural')).toBe(false)
    expect(hasMessageBlock('')).toBe(false)
  })
})
