import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { stripIsolates } from '../src/i18n/isolate'

/**
 * A value inside a translated sentence keeps its own direction (LAN-003 rule 2).
 *
 * The template decides the sentence's direction; the value does not get to.
 * Without an isolate, the bidi algorithm may move a Latin run, a digit or a
 * neutral character such as `%` or `(` across the Arabic words around it, so a
 * sentence that reads "50% من البطاقات" can render as "%50 من البطاقات" and a
 * name can jump to the other end of the clause. Every interpolated value is
 * therefore wrapped in FSI/PDI for Arabic, and left exactly as written for
 * English.
 */

const FSI = '\u2068'
const PDI = '\u2069'

const catalogs = {
  en: {
    'cards.left': '{count} cards left for {deck}',
    'accuracy.line': 'Accuracy {pct}% on {name}',
    'path.line': 'Saved to {path}',
    'plural.cards': '{count, plural, one {# card} other {# cards}}',
    'percent.plural':
      '{percent}% of the trial ({covered} of {total, plural, one {# week} other {# weeks}})',
  },
  ar: {
    'cards.left': 'بقي {count} بطاقة في {deck}',
    'accuracy.line': 'الدقة {pct}% على {name}',
    'path.line': 'حُفظ في {path}',
    'plural.cards':
      '{count, plural, zero {لا بطاقات} one {# بطاقة} two {# بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}}',
    'percent.plural':
      '{percent}% من التجربة ({covered} من {total, plural, zero {# أسابيع} one {# أسبوع} two {# أسبوعان} few {# أسابيع} many {# أسبوعًا} other {# أسبوع}})',
  },
}

const ar = createTranslator('ar', catalogs)
const en = createTranslator('en', catalogs)

describe('bidi isolation of interpolated values', () => {
  it('isolates a Latin name inside an Arabic sentence', () => {
    const out = ar.t('cards.left', { count: 3, deck: 'Biology 101' })
    expect(out).toContain(`${FSI}Biology 101${PDI}`)
    expect(out).toContain(`${FSI}3${PDI}`)
  })

  it('isolates a number and a percent, so the percent cannot cross the digit', () => {
    const out = ar.t('accuracy.line', { pct: 50, name: 'سميرة' })
    // The percent sign is part of the isolated run (S4-S60). Left outside, it is a neutral mark
    // next to an isolate and the bidi algorithm drew it on the far side of the digits.
    expect(out).toContain(`${FSI}50%${PDI}`)
    expect(out).toContain(`${FSI}سميرة${PDI}`)
    expect(out).not.toContain(`${PDI}%`)
  })

  it('isolates a mixed string (Latin, digits and punctuation together)', () => {
    const out = ar.t('path.line', { path: '/courses/bio-101/lesson-3 (draft)' })
    expect(out).toContain(`${FSI}/courses/bio-101/lesson-3 (draft)${PDI}`)
  })

  it('isolates the counted number inside an Arabic plural block', () => {
    const out = ar.t('plural.cards', { count: 3 })
    expect(out).toContain(`${FSI}3${PDI}`)
  })

  it('isolates a percent sign with its number inside a plural message', () => {
    // The same rule the plain path already applied to `{pct}%`. Left outside the isolate, the sign
    // is a neutral mark beside one, and an Arabic line may draw it on the far side of the digits.
    const out = ar.t('percent.plural', { percent: 50, covered: 3, total: 8 })
    expect(out).toContain(`${FSI}50%${PDI}`)
    expect(out).toContain(`${FSI}3${PDI}`)
  })

  it('leaves an English sentence exactly as written', () => {
    expect(en.t('cards.left', { count: 3, deck: 'Biology 101' })).toBe(
      '3 cards left for Biology 101',
    )
    expect(en.t('accuracy.line', { pct: 50, name: 'Samira' })).toBe('Accuracy 50% on Samira')
  })

  it('strips back to the plain sentence, so a consumer can compare or copy it', () => {
    expect(stripIsolates(ar.t('cards.left', { count: 3, deck: 'Biology 101' }))).toBe(
      'بقي 3 بطاقة في Biology 101',
    )
  })

  it('leaves an unknown placeholder as written instead of isolating a marker', () => {
    expect(ar.t('cards.left', { count: 3 })).toBe(`بقي ${FSI}3${PDI} بطاقة في {deck}`)
  })

  it('turns isolation off for a call site that is not text on screen', () => {
    // A URL, a path or a clipboard string must stay byte-clean: the isolates are
    // invisible, so one inside an href is a link that looks identical and 404s.
    expect(ar.t('path.line', { path: '/courses/bio-101' }, { isolate: false })).toBe(
      'حُفظ في /courses/bio-101',
    )
    expect(ar.t('plural.cards', { count: 3 }, { isolate: false })).toBe('3 بطاقات')
  })
})
