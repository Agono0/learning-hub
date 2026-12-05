/**
 * The rollout bucket on the release readiness panel, in the reader's numerals.
 *
 * The panel used to read its words from a copy module of its own and write the bucket number into
 * the markup as a `<bdi dir="ltr">` island, so an Arabic reader with the `arab` numerals preference
 * saw a Latin `98` in the middle of an Arabic sentence: no preference, and a forced LTR run instead
 * of an isolate. The words are in the `release-readiness` lane catalog now and the bucket is a
 * message argument, so the translator writes it and isolates it. This is the guard.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { ReleaseReadinessPanel } from '../../src/components/ReleaseReadinessPanel'

const FSI = '\u2068'
const PDI = '\u2069'

/** `98` as the Arabic-Indic digits the preference asks for, so the expectation is about them. */
const arab = (latin: string) =>
  latin.replace(
    /[0-9]/g,
    (d) => '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'[Number(d)],
  )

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

describe('the release readiness panel in Arabic with Arabic numerals', () => {
  it('writes the rollout bucket in Arabic-Indic digits, isolated inside the sentence', () => {
    setLanguage('ar', 'arab')
    const { container } = render(<ReleaseReadinessPanel />)
    const text = container.textContent ?? ''
    // The default install id puts this install in bucket 98.
    expect(text).toContain(`الشريحة ${FSI}${arab('98')}${PDI}.`)
    expect(text).not.toContain('الشريحة 98')
  })
})

describe('the release readiness panel in English', () => {
  it('keeps the sentence and the Latin digits exactly as they were', () => {
    setLanguage('en', 'auto')
    const { container } = render(<ReleaseReadinessPanel />)
    const text = container.textContent ?? ''
    expect(text).toContain('This install falls in bucket 98.')
    expect(text).toContain('This install is not inside the first stage yet.')
  })
})
