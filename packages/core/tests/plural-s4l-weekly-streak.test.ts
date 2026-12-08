import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { expectEnglishCopy } from './support/english-copy'

/**
 * `s4l.weekly.streak` is the streak card's sub-line on the weekly screen. It carries a freeze count,
 * so the Arabic noun has to follow that count; it read one frozen form (`count-not-plural`).
 *
 * English is asserted as a template plus its values (see support/english-copy). Arabic is asserted
 * as rendered sentences, because Arabic is the copy under test.
 */
const KEY = 's4l.weekly.streak'
const ar = (freezes: number) => createTranslator('ar').t(KEY, { best: 7, freezes }, { isolate: false })

describe('s4l.weekly.streak', () => {
  it('keeps its English template and the values it is given', () => {
    const rendered = expectEnglishCopy(KEY, { best: 7, freezes: 3 })
    expect(rendered).toContain('7')
  })

  it('selects the Arabic noun form instead of one frozen form', () => {
    expect(ar(0)).toContain('صفر تجميدات')
    expect(ar(1)).toContain('تجميد واحد')
    expect(ar(2)).toContain('تجميدان')
    expect(ar(3)).toContain('3 تجميدات')
    expect(ar(11)).toContain('11 تجميدًا')
    // The defect this test exists for: one form serving every count.
    expect(ar(3)).not.toBe(ar(11).replace('11', '3'))
  })
})
