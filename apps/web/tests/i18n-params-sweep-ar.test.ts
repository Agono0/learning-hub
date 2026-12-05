/**
 * A count reaches the Arabic catalog as a number, not as text pasted into the resolved sentence
 * (#3126).
 *
 * The Arabic catalogs select on the count - `l9.presence.count` is `{n, plural, zero {لا أحد هنا
 * الآن} one {...} two {...} few {# أشخاص هنا الآن} ...}` - and the plural sweep
 * (`packages/core/tests/plural-sweep-ar.test.ts`) is what put those forms there. The call sites were
 * still doing `t(key).replace('{n}', String(n))`, which finds no `{n}` in a plural message: the
 * reader got the ICU source, `{n, plural, zero {لا أحد هنا الآن} ...}`, instead of a sentence. A
 * count handed to the translator as a number also gets the digits the reader chose, and in Arabic
 * the number is isolated so the bidi algorithm cannot move it across the words around it.
 *
 * On main the first test fails for the right reason: the output contains the raw plural message.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { ar as arSocial } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social.ar'
import { PresenceStrip } from '../src/components/PresencePanel'
import { SAFETY_STRINGS, fill } from '../src/components/backup/safety-strings'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const tAr = createTranslator('ar', { ar: { ...arSocial } }, { numerals: 'arab' })

describe('a count handed to the Arabic catalog', () => {
  it('resolves the plural form and writes the digits the reader chose', () => {
    const out = html(
      React.createElement(PresenceStrip, { view: { listed: [], rest: 2, count: 5 }, t: tAr }),
    )

    expect(out).not.toContain('plural')
    expect(out).not.toContain('{n')
    expect(out).toContain('٥')
  })
})

describe('fill', () => {
  it('formats the number instead of pasting its digits', () => {
    expect(fill(SAFETY_STRINGS.en.size, 1234, 'en')).toBe('1,234 KB')
  })
})
