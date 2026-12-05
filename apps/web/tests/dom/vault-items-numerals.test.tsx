/**
 * The vault item tools' numbers, in the reader's numerals.
 *
 * These three components read their words from a copy module of their own, which built a translator
 * over its own catalog: the numbers were already going through the app translator, so the seconds
 * left on an authenticator code were already Arabic-Indic and already isolated. The strings are a
 * lane catalog now, which must not change any of that, so this locks the rendering the copy module
 * had. The code itself stays Latin digits: it is a secret the reader copies into another device.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { VaultTotpCode } from '../../src/components/VaultTotpCode'
import { VaultExpiryField } from '../../src/components/VaultExpiryField'

const FSI = '\u2068'
const PDI = '\u2069'

/** `7` as the Arabic-Indic digits the preference asks for. */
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

describe('the authenticator code in Arabic with Arabic numerals', () => {
  it('writes the seconds left in Arabic-Indic digits and isolates both values', () => {
    setLanguage('ar', 'arab')
    const { container } = render(<VaultTotpCode body="totp: JBSWY3DPEHPK3PXP" />)
    const label = container.querySelector('p[data-vault-secret]')?.getAttribute('aria-label') ?? ''
    // The code is Latin digits, spaced, in its own isolate; the countdown is in the reader's digits.
    expect(label).toMatch(
      new RegExp(`^الرمز ${FSI}[0-9]( [0-9]){5}${PDI}، باقي ${FSI}[\\u0660-\\u0669]+${PDI} ثانية$`),
    )
  })

  it('keeps the code Latin in English too', () => {
    setLanguage('en', 'auto')
    const { container } = render(<VaultTotpCode body="totp: JBSWY3DPEHPK3PXP" />)
    const label = container.querySelector('p[data-vault-secret]')?.getAttribute('aria-label') ?? ''
    expect(label).toMatch(/^Code [0-9]( [0-9]){5}, [0-9]+ seconds left$/)
  })
})

describe('the expiry choices in Arabic with Arabic numerals', () => {
  it('writes the day count in Arabic-Indic digits and keeps the words around it', () => {
    setLanguage('ar', 'arab')
    const { container } = render(
      <VaultExpiryField value={{ kind: 'at', at: Date.now() + 86400000 }} onChange={() => {}} />,
    )
    const text = container.textContent ?? ''
    expect(text).toContain(`بعد ${FSI}${arab('7')}${PDI} أيام`)
    expect(text).toContain(`بعد ${FSI}${arab('30')}${PDI} يومًا`)
    // The one-day choice has no numeral in Arabic, so it is untouched.
    expect(text).toContain('بعد يوم واحد')
    expect(text).not.toContain('بعد 7 أيام')
  })
})

describe('the expiry choices in English', () => {
  it('keeps the labels exactly as they were', () => {
    setLanguage('en', 'auto')
    const { container } = render(
      <VaultExpiryField value={{ kind: 'at', at: Date.now() + 86400000 }} onChange={() => {}} />,
    )
    const text = container.textContent ?? ''
    expect(text).toContain('In 1 day')
    expect(text).toContain('In 7 days')
    expect(text).toContain('In 30 days')
  })
})
