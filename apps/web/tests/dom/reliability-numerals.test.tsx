/**
 * The quantities on the reliability panel, in the reader's numerals.
 *
 * Every number on this panel used to be written straight into the markup inside a `<bdi dir="ltr">`
 * of its own: an Arabic reader with the `arab` numerals preference read "الهدف: 99.9%" with Latin
 * digits in a forced LTR island, and nothing isolated the number from the sentence around it. The
 * words are in the `reliability-panel` lane catalog now and the quantities are message arguments
 * written by the app formatters, so they follow the preference and the translator isolates them.
 * The English half is asserted too, because the same change must not move a digit or a word there.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { ReliabilityPanel } from '../../src/components/ReliabilityPanel'

const FSI = '\u2068'
const PDI = '\u2069'
const ARABIC_DECIMAL = '\u066B'

/** `99.9` as the Arabic-Indic digits and separator the preference asks for. */
const arab = (latin: string) =>
  latin
    .replace(
      /[0-9]/g,
      (d) => '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'[Number(d)],
    )
    .replace('.', ARABIC_DECIMAL)

const iso = (text: string) => `${FSI}${text}${PDI}`

function setLanguage(locale: string, numerals: string) {
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
  window.localStorage.setItem('language.numerals', JSON.stringify(numerals))
}

beforeEach(async () => {
  cleanup()
  await ensureCatalog('ar')
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
  window.localStorage.removeItem('language.numerals')
})

describe('the reliability panel in Arabic with Arabic numerals', () => {
  it('writes every quantity in Arabic-Indic digits, isolated inside its sentence', () => {
    setLanguage('ar', 'arab')
    const { container } = render(<ReliabilityPanel />)
    const text = container.textContent ?? ''
    // Budget: target, the failures the target allows, the share spent.
    expect(text).toContain(`الهدف: ${iso(`${arab('99.9')}%`)}.`)
    expect(text).toContain(`الإخفاقات التي يسمح بها الهدف: ${iso(arab('100'))}.`)
    expect(text).toContain(`نسبة ما صُرف من الميزانية: ${iso(`${arab('40')}%`)}.`)
    // The outage definition stays an LTR threshold line, but its digits follow the preference.
    expect(text).toContain(`${arab('20')} / ${arab('5')}% / ${arab('5')} min`)
    // The affected share and the nightly streak.
    expect(text).toContain(`نسبة المتأثر: ${iso(`${arab('0.0')}%`)}.`)
    expect(text).toContain(
      `إخفاقات متتالية من الأحدث: ${iso(arab('1'))} / ${iso(arab('3'))}. تشغيلات مفقودة: ${iso(arab('0'))}.`,
    )
    // None of the Latin forms the panel used to show survive.
    for (const latin of ['99.9%', '100.', '40%', '20 / 5%', '0.0%', '1 / 3'])
      expect(text, latin).not.toContain(latin)
  })
})

describe('the reliability panel in English', () => {
  it('keeps every number and word exactly as they were', () => {
    setLanguage('en', 'auto')
    const { container } = render(<ReliabilityPanel />)
    const text = container.textContent ?? ''
    expect(text).toContain(
      'Target: 99.9%. Failures the target allows: 100. Share of the budget spent: 40%.',
    )
    expect(text).toContain('20 / 5% / 5 min')
    expect(text).toContain('Affected share: 0.0%.')
    expect(text).toContain('Failures in a row from the newest: 1 / 3. Missing runs: 0.')
  })
})
