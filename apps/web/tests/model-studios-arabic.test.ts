/**
 * The four model studios' Arabic (#2457).
 *
 * The keys landed English-only, so parity was red and the studios would have painted keys in
 * Arabic. This holds the Arabic the copy lane wrote: every key has a value, it is not the English
 * one, it carries Arabic letters, it keeps every placeholder the English carries (a lost `{name}`
 * paints a label with a hole in it), and the three sentences with a count inside render their
 * number through the plural block with no brace or `#` left behind.
 */
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'
import { formatMessage } from '@learning-hub/core/i18n/plural'

const STUDIOS: Record<string, number> = {
  counterfactual: 46,
  embodiedlearning: 44,
  modelinquiry: 59,
  systemdynamics: 62,
}

const keysOf = (studio: string, count: number): string[] =>
  Array.from({ length: count }, (_, i) => `s4m.${studio}.${String(i + 1).padStart(2, '0')}`)

/** The flat arguments a value carries; a plural block's branches are not arguments. */
const placeholders = (value: string): string[] =>
  value.includes('plural,')
    ? []
    : [...value.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort()

const arabic = /[\u0600-\u06FF]/

describe('the four model studios speak Arabic', () => {
  it('has an Arabic value for every key, and it is not the English one', () => {
    for (const [studio, count] of Object.entries(STUDIOS)) {
      for (const key of keysOf(studio, count)) {
        expect(en[key], `en is missing ${key}`).toBeTruthy()
        expect(ar[key], `ar is missing ${key}`).toBeTruthy()
        expect(ar[key], `ar repeats the English for ${key}`).not.toBe(en[key])
      }
    }
  })

  it('writes Arabic letters in every value', () => {
    for (const [studio, count] of Object.entries(STUDIOS)) {
      for (const key of keysOf(studio, count)) {
        expect(ar[key], `${key} carries no Arabic`).toMatch(arabic)
      }
    }
  })

  it('keeps every placeholder the English carries', () => {
    for (const [studio, count] of Object.entries(STUDIOS)) {
      for (const key of keysOf(studio, count)) {
        expect(placeholders(ar[key]), `${key} lost or gained a placeholder`).toEqual(
          placeholders(en[key]),
        )
      }
    }
  })

  it('pins the 211 keys this lane adds, so the number in the PR body cannot drift', () => {
    // #6989 states 211 in its body; a number that lives only there goes stale without saying so.
    const total = Object.values(STUDIOS).reduce((sum, count) => sum + count, 0)
    expect(total).toBe(211)
  })

  it('keeps the count in a plural block, in both locales', () => {
    const counted: Array<[string, string]> = [
      ['s4m.modelinquiry.56', 'n'],
      ['s4m.systemdynamics.53', 'steps'],
      ['s4m.systemdynamics.59', 'n'],
    ]
    for (const [key, arg] of counted) {
      expect(ar[key], `${key} lost its Arabic plural block`).toContain(`{${arg}, plural,`)
      expect(en[key], `${key} lost its English plural block`).toContain(`{${arg}, plural,`)
    }
  })

  it('renders the counted sentences with their number and nothing left over', () => {
    const counted: Array<[string, Record<string, string | number>, string]> = [
      ['s4m.modelinquiry.56', { n: 3 }, 'n'],
      ['s4m.systemdynamics.53', { desc: 'تأخير', steps: 4 }, 'steps'],
      ['s4m.systemdynamics.59', { n: 11 }, 'n'],
    ]
    for (const [key, params, arg] of counted) {
      const rendered: string[] = []
      for (const count of [0, 1, 2, 3, 11, 100]) {
        const out = formatMessage(ar[key], { ...params, [arg]: count }, 'ar')
        expect(out, `${key} at ${count} kept a placeholder`).not.toMatch(/[{}]/)
        expect(out, `${key} at ${count} kept a hash`).not.toMatch(/#/)
        expect(out, `${key} at ${count} lost its Arabic`).toMatch(arabic)
        rendered.push(out)
      }
      // Zero negates and one, two, few, many and other each read differently: six sentences,
      // not one fixed form with a number dropped into it.
      expect(new Set(rendered).size, `${key} repeats a form`).toBe(6)
    }
  })
})
