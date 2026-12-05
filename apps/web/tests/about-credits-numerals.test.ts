/**
 * The numbers on Settings > About follow the reader's numeral preference, and a scope word the
 * catalogs do not know is never printed as a key path (#2938).
 *
 * The page formatted every count with `formatNumber(n, locale)` and stopped. Digits come from the
 * fourth argument, and `resolveNumberingSystem` answers `arab` only when the preference says so -
 * otherwise `latn`, for every locale. So the page printed Latin digits whatever
 * `language.numerals` said, and an Arabic reader who asked for Arabic-Indic numerals never got
 * them. The scope line was built by concatenation, `t('about.notices.scope.' + row.scope)`, so a
 * scope the catalogs do not carry reached the screen as that whole string.
 *
 * Reverting either change fails here: drop the `numerals` argument and the two Arabic-Indic tests
 * find Latin digits; drop `scopeLabel` and the last test finds the key path in the markup.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core'
import { AboutCredits, type CreditsData } from '../src/components/settings/AboutCredits'
import credits from '../public/credits.json'

const data = credits as unknown as CreditsData

const render = (locale: string, numerals: string | undefined, d: CreditsData = data) => {
  const { t } = createTranslator(locale)
  return renderToString(
    React.createElement(AboutCredits, { data: d, locale, t, numerals }),
  ).replace(/<!-- -->/g, '')
}

const ARABIC_INDIC = /[\u0660-\u0669]/

describe('AboutCredits numerals and scope', () => {
  it('prints Arabic-Indic digits on an Arabic page when the reader asked for them', () => {
    expect(render('ar', 'arab')).toMatch(ARABIC_INDIC)
  })

  it('prints Arabic-Indic digits on an English page when the reader asked for them', () => {
    const out = render('en', 'arab')
    expect(out).toMatch(ARABIC_INDIC)
    // The words stay English; only the digits change.
    expect(out).toContain('Files credited')
  })

  it('keeps Latin digits on an Arabic page when the reader asked for Latin', () => {
    expect(render('ar', 'latn')).not.toMatch(ARABIC_INDIC)
  })

  it('prints an unknown scope word as itself, never as a catalog key path', () => {
    const withUnknownScope = {
      ...data,
      notices: [
        ...data.notices,
        {
          ...data.notices[0]!,
          name: 'an-unlisted-package',
          version: '1.0.0',
          scope: 'staging',
        },
      ],
    } as unknown as CreditsData

    const out = render('en', 'latn', withUnknownScope)
    expect(out).toContain('staging')
    expect(out).not.toContain('about.notices.scope.staging')
  })
})
