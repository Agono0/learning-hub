/**
 * The weakness radar's sentence, in the reader's language.
 *
 * The sentence is built in core (`weaknessRadar`), which cannot know the language, so the panel is
 * the only place it becomes words. This test drives all four shapes the function can return through
 * that panel, in English and in Arabic, and checks the two things a hurried fix gets wrong: the
 * lapse count picks its own Arabic plural category, and the percentage is written by the number
 * formatter, so it follows the stored numerals preference instead of always printing Latin digits.
 *
 * The "nothing yet" shape is the one exception: /curriculum renders the panel only when the radar
 * found a weak skill or a leech, so that sentence never reaches a reader on this surface. It is
 * rendered here through the same message and translator the panel uses, not through the panel.
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { renderMessage } from '@learning-hub/core/i18n/message'
import { weaknessRadar, type WeaknessRadar } from '@learning-hub/core/weakness'
import { formatPercent } from '@learning-hub/core/i18n'
import { createAppTranslator } from '@/lib/app-translator'
import { WeaknessRadarPanel } from '../app/curriculum/weakness-radar-panel'

const ARABIC = /[\u0600-\u06FF]/

/** An Arabic message isolates every value it interpolates (LAN-003 rule 2): FSI/PDI, invisible. */
const plain = (text: string): string => text.replace(/[\u2068\u2069]/g, '')

/** The translator the curriculum page builds: the stored locale and numerals preference. */
function translator(locale: string, numerals: 'auto' | 'latn' | 'arab' = 'auto') {
  return createAppTranslator(locale, numerals)
}

/** The panel as /curriculum renders it, as markup. */
function panel(radar: WeaknessRadar, locale: string, numerals: 'auto' | 'latn' | 'arab' = 'auto') {
  return plain(
    renderToStaticMarkup(
      <WeaknessRadarPanel
        radar={radar}
        t={translator(locale, numerals)}
        formatPercent={(fraction) => formatPercent(fraction, locale, undefined, numerals)}
      />,
    ),
  )
}

/** The sentence alone, the way the panel writes it. */
function sentence(
  radar: WeaknessRadar,
  locale: string,
  numerals: 'auto' | 'latn' | 'arab' = 'auto',
) {
  const { t } = translator(locale, numerals)
  return plain(renderMessage(radar.summary, t))
}

const SKILL_LEECH = weaknessRadar({
  skills: [{ skillId: 1, name: 'Derivatives', pKnown: 0.2, attempts: 9 }],
  leeches: [{ cardId: 12, lapses: 8, preview: 'Raft leader commit' }],
  overconfidentCards: 0,
})

const SKILL_ONLY = weaknessRadar({
  skills: [{ skillId: 1, name: 'Derivatives', pKnown: 0.734, attempts: 9 }],
  leeches: [],
  overconfidentCards: 0,
})

const LEECH_ONLY = weaknessRadar({
  skills: [],
  leeches: [{ cardId: 7, lapses: 3, preview: 'Chain rule' }],
  overconfidentCards: 0,
})

const NOTHING_YET = weaknessRadar({ skills: [], leeches: [], overconfidentCards: 0 })

describe('the weakness radar sentence is a catalog message, not an English string', () => {
  it('is one of four keys, and carries numbers as numbers', () => {
    expect(SKILL_LEECH.summary.key).toBe('cls.mock.radar.skillAndLeech')
    expect(SKILL_ONLY.summary.key).toBe('cls.mock.radar.skill')
    expect(LEECH_ONLY.summary.key).toBe('cls.mock.radar.leech')
    expect(NOTHING_YET.summary.key).toBe('cls.mock.radar.none')
    expect(typeof SKILL_LEECH.summary.params?.count).toBe('number')
    expect(typeof SKILL_ONLY.summary.params?.pct).toBe('number')
  })
})

describe('the radar panel reads in English', () => {
  it('names the weakest skill and the worst leech', () => {
    const html = panel(SKILL_LEECH, 'en')
    expect(html).toContain('Weakness radar')
    expect(html).toContain(
      'Weakest skill: Derivatives. Worst leech: Raft leader commit (8 lapses).',
    )
  })

  it('names the percentage when there is no leech', () => {
    expect(sentence(SKILL_ONLY, 'en')).toBe(
      'Weakest skill: Derivatives (73% known). Practice it before new material.',
    )
  })

  it('names the slipping card when there is no ranked skill', () => {
    expect(sentence(LEECH_ONLY, 'en')).toBe('Watch the leeches — “Chain rule” keeps slipping.')
  })

  it('has a calm sentence for an empty radar, which this page never shows', () => {
    expect(sentence(NOTHING_YET, 'en')).toBe(
      'No clear weaknesses yet — keep reviewing and the radar fills in.',
    )
  })
})

describe('the radar panel reads in Arabic, with no English left in it', () => {
  it('names the weakest skill and the worst leech in Arabic', () => {
    const html = panel(SKILL_LEECH, 'ar')
    expect(html).toContain('رادار الضعف')
    expect(html).toContain('أضعف مهارة')
    expect(html).toContain('أسوأ بطاقة عالقة')
    // The heading was already Arabic; the sentence under it was the defect. It is Arabic now, and
    // the English words it used to carry are gone.
    expect(html).not.toContain('Weakest skill')
    expect(html).not.toContain('Worst leech')
    expect(html).not.toContain('lapses')
    // The skill name and the card front are the learner's own content: they stay as written.
    expect(html).toContain('Derivatives')
    expect(html).toContain('Raft leader commit')
    expect(panel(SKILL_LEECH, 'ar', 'arab')).toContain('٢٠٪')
  })

  it('formats the mastery-row percentage with the reader’s numeral preference', () => {
    expect(panel(SKILL_ONLY, 'ar', 'arab')).toContain('٧٣٪')
    expect(panel(SKILL_ONLY, 'ar', 'latn')).toContain('73%')
  })

  it('writes the lapse count in the category Arabic gives it', () => {
    // 8 is "few", 11 is "many", 100 is "other": three different words for one noun.
    const at = (lapses: number) =>
      sentence(
        weaknessRadar({
          skills: [{ skillId: 1, name: 'Derivatives', pKnown: 0.2, attempts: 9 }],
          leeches: [{ cardId: 12, lapses, preview: 'Raft leader commit' }],
          overconfidentCards: 0,
        }),
        'ar',
      )
    expect(at(8)).toContain('مرات نسيان')
    expect(at(11)).toContain('مرة نسيان')
    expect(at(100)).toContain('نسيان')
    expect(at(8)).not.toContain('مرة نسيان')
  })

  it('names the percentage in Arabic', () => {
    expect(sentence(SKILL_ONLY, 'ar')).toBe(
      'أضعف مهارة: Derivatives (73% مكتسبة). راجعها قبل المادة الجديدة.',
    )
  })

  it('names the slipping card in Arabic', () => {
    expect(sentence(LEECH_ONLY, 'ar')).toBe('انتبه إلى البطاقات العالقة — «Chain rule» تظل تتعثر.')
  })

  it('has a calm Arabic sentence for an empty radar, which this page never shows', () => {
    expect(sentence(NOTHING_YET, 'ar')).toBe('لا ضعف واضح بعد — واصل المراجعة وسيمتلئ الرادار.')
  })
})

describe('the numbers follow the stored numerals preference, not the locale', () => {
  it('keeps Latin digits under the default preference (spec 13.11: UI chrome stays Latin)', () => {
    // `auto` is what a reader who never touched the setting has.
    expect(sentence(SKILL_ONLY, 'ar', 'auto')).toContain('(73%')
    expect(sentence(SKILL_ONLY, 'ar', 'latn')).toContain('(73%')
    expect(sentence(SKILL_LEECH, 'ar', 'auto')).toContain('(8 مرات نسيان)')
  })

  it('writes Arabic-Indic digits when the reader chose them', () => {
    expect(sentence(SKILL_ONLY, 'ar', 'arab')).toContain('(٧٣%')
    expect(sentence(SKILL_LEECH, 'ar', 'arab')).toContain('(٨ مرات نسيان)')
  })

  it('rounds the percentage through the formatter, not with a Math.round in core', () => {
    // 0.734 * 100 is 73.400000000000006 in binary floating point; the number block rounds it.
    expect(SKILL_ONLY.summary.params?.pct).not.toBe(73)
    expect(sentence(SKILL_ONLY, 'en')).toContain('73%')
    expect(sentence(SKILL_ONLY, 'en')).not.toContain('73.4')
  })
})

describe('a leech card without a front preview', () => {
  it("is named by its number, in the reader's digits", () => {
    const radar = weaknessRadar({
      skills: [],
      leeches: [{ cardId: 42, lapses: 3 }],
      overconfidentCards: 0,
    })
    expect(sentence(radar, 'en')).toBe('Watch the leeches — “card #42” keeps slipping.')
    expect(sentence(radar, 'ar', 'arab')).toBe(
      'انتبه إلى البطاقات العالقة — «البطاقة #٤٢» تظل تتعثر.',
    )
    // The list row under the sentence names the same card the same way.
    expect(panel(radar, 'ar', 'arab')).toContain('البطاقة #٤٢')
  })
})

describe('the panel still shows the ranked rows', () => {
  it('renders the leech list and the confident-wrong line in Arabic', () => {
    const html = panel(
      weaknessRadar({
        skills: [{ skillId: 1, name: 'Derivatives', pKnown: 0.2, attempts: 9 }],
        leeches: [{ cardId: 12, lapses: 8, preview: 'Raft leader commit' }],
        overconfidentCards: 2,
      }),
      'ar',
    )
    expect(html).toContain('البطاقات العالقة')
    expect(html).toContain('تدرّب عليها في التحليلات')
    expect(html).toMatch(ARABIC)
  })
})
