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
    'ratio.plural': '{done}/{total} {total, plural, one {lesson} other {lessons}} done',
    'range.plural': '{from}-{to} in {to, plural, one {week} other {weeks}}',
    'names.dash': '{left} - {right} · {n, plural, one {one note} other {# notes}}',
    'of.plural': '{done} of {total, plural, one {# lesson} other {# lessons}}',
    'percent.plural':
      '{percent}% of the trial ({covered} of {total, plural, one {# week} other {# weeks}})',
    'ratio.percent': '{done}/{total}% of {total, plural, one {lesson} other {lessons}}',
  },
  ar: {
    'cards.left': 'بقي {count} بطاقة في {deck}',
    'accuracy.line': 'الدقة {pct}% على {name}',
    'path.line': 'حُفظ في {path}',
    'plural.cards':
      '{count, plural, zero {لا بطاقات} one {# بطاقة} two {# بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}}',
    'ratio.plural':
      '{done}/{total} {total, plural, zero {دروس مكتملة} one {درس مكتمل} two {درسان مكتملان} few {دروس مكتملة} many {درسًا مكتملًا} other {درس مكتمل}}',
    'range.plural':
      '{from}-{to} في {to, plural, zero {أسابيع} one {أسبوع} two {أسبوعان} few {أسابيع} many {أسبوعًا} other {أسبوع}}',
    'names.dash':
      '{left} - {right} · {n, plural, zero {لا ملاحظات} one {ملاحظة واحدة} two {ملاحظتان} few {ملاحظات} many {ملاحظة} other {ملاحظة}}',
    'of.plural':
      '{done} من {total, plural, zero {# دروس} one {# درس} two {# درسان} few {# دروس} many {# درسًا} other {# درس}}',
    'percent.plural':
      '{percent}% من التجربة ({covered} من {total, plural, zero {# أسابيع} one {# أسبوع} two {# أسبوعان} few {# أسابيع} many {# أسبوعًا} other {# أسبوع}})',
    'ratio.percent':
      '{done}/{total}% من {total, plural, zero {دروس مكتملة} one {درس مكتمل} two {درسان مكتملان} few {دروس مكتملة} many {درسًا مكتملًا} other {درس مكتمل}}',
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

  it('isolates a ratio in a plural message as one run, so the numbers cannot swap sides', () => {
    // The slash sits between the two slots in the catalog message, so isolating each slot left two
    // neutral objects either side of it and an Arabic line drew 3/12 as 12/3 (#4785). The plural
    // path now folds the pair the way isolateNumberRuns already folded a template without a block.
    const out = ar.t('ratio.plural', { done: 3, total: 12 })
    expect(out).toContain(`${FSI}3/12${PDI}`)
    expect(out).not.toContain(`${FSI}3${PDI}`)
  })

  it('isolates a range the same way, because a dash between two numbers is one figure', () => {
    expect(ar.t('range.plural', { from: 3, to: 12 })).toContain(`${FSI}3-12${PDI}`)
  })

  it('leaves two words either side of a dash as two runs', () => {
    // Folding is for a pair of numbers. Two names joined by a dash are two runs in any direction,
    // and one isolate around both would reorder them.
    const out = ar.t('names.dash', { left: 'سميرة', right: 'بشير', n: 2 })
    expect(out).toContain(`${FSI}سميرة${PDI}`)
    expect(out).toContain(`${FSI}بشير${PDI}`)
  })

  it('leaves the "X of Y" form as two runs, which reads correctly in Arabic', () => {
    const out = ar.t('of.plural', { done: 3, total: 12 })
    expect(out).toContain(`${FSI}3${PDI}`)
    expect(out).toContain(`${FSI}12${PDI}`)
  })

  it('keeps a percent that follows a joined pair inside the same run', () => {
    // The pair folds first, then the sign attaches to the number it follows: one figure, `3/12%`.
    // Left outside the isolate the sign is a neutral mark beside a number, and an Arabic line may
    // draw it on the far side of the digits.
    const out = ar.t('ratio.percent', { done: 3, total: 12 })
    expect(out).toContain(`${FSI}3/12%${PDI}`)
    expect(out).not.toContain(`${FSI}3/12${PDI}%`)
  })

  it('folds a range with nothing attached to it', () => {
    // The same Arabic shape as the case above, asserted for what is absent: a folded range must not
    // pick up a sign or a second isolate. One fixture key covers both - a second key with a
    // byte-identical Arabic value would have been a fixture for the gate to trip over, not a case.
    const out = ar.t('range.plural', { from: 3, to: 12 })
    expect(out).toContain(`${FSI}3-12${PDI}`)
    expect(out).not.toContain('%')
  })

  it('isolates a percent sign with its number inside a plural message', () => {
    // The same rule the plain path already applied to `{pct}%`. Left outside the isolate, the sign
    // is a neutral mark beside one, and an Arabic line may draw it on the far side of the digits.
    const out = ar.t('percent.plural', { percent: 50, covered: 3, total: 8 })
    expect(out).toContain(`${FSI}50%${PDI}`)
    expect(out).toContain(`${FSI}3${PDI}`)
  })

  it('writes an English ratio exactly as written', () => {
    expect(en.t('ratio.plural', { done: 3, total: 12 })).toBe('3/12 lessons done')
    expect(en.t('range.plural', { from: 3, to: 12 })).toBe('3-12 in weeks')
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
