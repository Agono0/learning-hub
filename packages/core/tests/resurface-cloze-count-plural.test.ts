import { describe, expect, it } from 'vitest'
import { formatMessage } from '../src/i18n/index'
import { en } from '../src/i18n/catalogs/lanes/l7d-resurface'
import { ar } from '../src/i18n/catalogs/lanes/l7d-resurface.ar'
import { countText, type ClozeCheck } from '../src/resurface/cloze'

/**
 * The count line binds ICU plural parameters as numbers. A formatted string is read as `other`,
 * so the singular, the Arabic dual and the Arabic zero never render - the line reads as a count
 * that could not be counted. This drives the function that produces the params, not a copy of it.
 */
function check(kept: number, dropped: number): ClozeCheck {
  const cards = Array.from({ length: kept }, (_, i) => ({
    text: `sentence ${i}`,
    answers: [`a${i}`],
  }))
  return { kept: cards, dropped }
}

describe('resurface cloze count binds numbers to its plural parameters', () => {
  it('renders the English singular for one kept card', () => {
    const { key, params } = countText(check(1, 0))
    expect(formatMessage(en[key]!, params, 'en')).toContain('1 card made')
    expect(typeof params.n).toBe('number')
  })

  it('renders the Arabic dual for two kept cards', () => {
    const { key, params } = countText(check(2, 0))
    expect(formatMessage(ar[key]!, params, 'ar')).toContain('بطاقتان جاهزتان')
  })

  it('renders the Arabic zero form when nothing was dropped', () => {
    const { key, params } = countText(check(3, 0))
    expect(formatMessage(ar[key]!, params, 'ar')).toContain('لا شيء مستبعد')
  })
})
