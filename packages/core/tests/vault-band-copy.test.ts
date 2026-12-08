import { describe, expect, it } from 'vitest'
import { SIZE_BAND_KB } from '../src/private-vault/versions'
import { formatMessage } from '../src/i18n/plural'
import { formatNumber } from '../src/i18n/format-options'
import { ar } from '../src/i18n/catalogs/lanes/vault-items.ar'
import { en } from '../src/i18n/catalogs/lanes/vault-items'

/**
 * The badge prints where a size band ends. Those numbers are the same constants sizeBand compares
 * against, so this asserts the copy against the constants rather than against a literal: a boundary
 * that moves takes the sentence with it, and a sentence that stops agreeing with the constant fails
 * here instead of telling a reader their vault holds a size it does not hold.
 */
const params = {
  tiny: { size: SIZE_BAND_KB.tiny },
  small: { from: SIZE_BAND_KB.tiny, to: SIZE_BAND_KB.small },
  medium: { from: SIZE_BAND_KB.small, to: SIZE_BAND_KB.medium },
  large: { size: SIZE_BAND_KB.medium },
} as const

describe('the size band copy states the constants it describes', () => {
  it('prints the boundary each band is compared against, in English', () => {
    expect(formatMessage(en['vaultitems.history.band.tiny'], params.tiny, 'en')).toBe(
      `Under ${SIZE_BAND_KB.tiny} KB`,
    )
    expect(formatMessage(en['vaultitems.history.band.small'], params.small, 'en')).toBe(
      `${SIZE_BAND_KB.tiny} to ${SIZE_BAND_KB.small} KB`,
    )
    expect(formatMessage(en['vaultitems.history.band.medium'], params.medium, 'en')).toBe(
      `${SIZE_BAND_KB.small} to ${SIZE_BAND_KB.medium} KB`,
    )
    expect(formatMessage(en['vaultitems.history.band.large'], params.large, 'en')).toBe(
      `Over ${SIZE_BAND_KB.medium} KB`,
    )
  })

  it('prints the same boundary in Arabic', () => {
    // The Arabic band templates are flat (`أقل من {size} ك.ب`), and a numeric argument on the flat
    // path now goes through the app formatter, so the boundary reaches an Arabic reader in the
    // digits that reader asked for. The assertion still pins the constant, in the shape the
    // sentence prints it (#7395).
    const arDigits = (value: number) => formatNumber(value, 'ar')
    expect(formatMessage(ar['vaultitems.history.band.tiny'], params.tiny, 'ar')).toContain(
      arDigits(SIZE_BAND_KB.tiny),
    )
    expect(formatMessage(ar['vaultitems.history.band.small'], params.small, 'ar')).toContain(
      arDigits(SIZE_BAND_KB.tiny),
    )
    expect(formatMessage(ar['vaultitems.history.band.medium'], params.medium, 'ar')).toContain(
      arDigits(SIZE_BAND_KB.medium),
    )
    expect(formatMessage(ar['vaultitems.history.band.large'], params.large, 'ar')).toContain(
      arDigits(SIZE_BAND_KB.medium),
    )
  })

  it('leaves no placeholder raw in either language', () => {
    for (const key of Object.keys(params) as (keyof typeof params)[]) {
      const p = params[key]
      for (const locale of ['en', 'ar'] as const) {
        const value = (locale === 'en' ? en : ar)[`vaultitems.history.band.${key}`]
        expect(formatMessage(value, p, locale)).not.toMatch(/[{}]/)
      }
    }
  })
})
