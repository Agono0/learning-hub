/**
 * The extra-time row names its minutes with a plural message, not the field label.
 *
 * `l9.acc.minutes` is the label of the number field. Used after a number it read "1 Minutes" in
 * English and "1 دقائق" in Arabic, the 3 to 10 plural, for every count from 1 to 120. These are
 * catalog and source checks, not a render of the row: the row sits behind a fetch.
 * The Arabic message is the agent's own wording and needs a native read.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { en as l9En } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import '../src/components/shared-lane-catalogs'

const KEY = 'l9.acc.minutesCount'
/** The lane's own keys, so a key that leaves the catalog fails here instead of being typed twice. */
const K = Object.fromEntries(Object.keys(l9En).map((k) => [k, k])) as Record<string, string>
const counts = [1, 2, 3, 11, 20, 100]

describe('the minutes count follows the plural rules of each language', () => {
  it('differs by count in Arabic, where one, two, few and many are different words', () => {
    const t = createTranslator('ar').t
    const forms = [1, 2, 3, 11].map((n) => t(KEY, { n }))
    expect(new Set(forms).size).toBe(4)
  })

  it('differs between one and many in English', () => {
    const t = createTranslator('en').t
    expect(t(KEY, { n: 1 })).not.toBe(t(KEY, { n: 20 }).replace('20', '1'))
  })

  it.each(['en', 'ar'])('is never the field label after a number (%s)', (locale) => {
    const t = createTranslator(locale).t
    for (const n of counts) {
      expect(t(KEY, { n })).not.toBe(`${n} ${t(K['l9.acc.minutes']!)}`)
    }
  })

  it('is what the extra-time row renders', () => {
    const src = readFileSync(
      join(__dirname, '..', 'src', 'components', 'CourseAccommodationsPanel.tsx'),
      'utf8',
    )
    expect(src).toContain(`t.t('${KEY}', { n: row.factor.minutes })`)
    expect(src).not.toMatch(/\$\{row\.factor\.minutes\}\s*\$\{t\.t\('l9\.acc\.minutes'\)\}/)
  })
})
