/**
 * Every shipped catalog message has to be valid for its own locale (I18N-009, FMT-004/FMT-007).
 *
 * The parity script already runs this rule, and it is the reason the seven missing Arabic zero forms
 * were visible at all: `npm run check:i18n` named each of them. What was missing is the rule inside
 * the test suite, so a six-form Arabic plural that loses a form fails `npm test` and not only a script
 * somebody has to remember to run. The second case is the control: it proves the rule bites on a
 * template that is missing zero, so the first case cannot pass by the rule doing nothing.
 */
import { describe, expect, it } from 'vitest'
import { CATALOGS, SUPPORTED_LOCALES } from '../src/i18n/index'
import { validateMessage } from '../src/i18n/plural'

describe('catalog messages are valid for their locale', () => {
  it('carries every CLDR plural category its locale uses', () => {
    const problems: string[] = []
    for (const locale of SUPPORTED_LOCALES) {
      for (const [key, value] of Object.entries(CATALOGS[locale])) {
        for (const problem of validateMessage(locale, value))
          problems.push(`${locale}:${key} ${problem}`)
      }
    }
    expect(problems).toEqual([])
  })

  it('reports a missing zero form, so the pass above is not vacuous', () => {
    expect(
      validateMessage('ar', '{n, plural, one {#} two {#} few {#} many {#} other {#}}'),
    ).toEqual(['plural n is missing zero'])
  })
})
