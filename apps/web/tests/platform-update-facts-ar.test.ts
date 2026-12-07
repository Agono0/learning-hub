import { describe, expect, it } from 'vitest'
import {
  defaultUpdateCase,
  standingUpdateRules,
  updateFacts,
  type UpdateFact,
  updateSummary,
  type UpdateCase,
} from '@/lib/platform-update-facts'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'

/** The two translators the page itself builds, so the tests read the sentences a reader gets. */
const EN_TRANSLATOR = createTranslator('en', { en: laneEn, ar: laneAr })
const AR_TRANSLATOR = createTranslator('ar', { en: laneEn, ar: laneAr })
const EN = EN_TRANSLATOR.t.bind(EN_TRANSLATOR)
const AR = AR_TRANSLATOR.t.bind(AR_TRANSLATOR)

const sayOf = (fact: UpdateFact | undefined): string =>
  fact ? AR(fact.valueKey, fact.params, { isolate: false }) : ''
const labelOf = (fact: UpdateFact | undefined): string =>
  fact ? AR(fact.labelKey, fact.params, { isolate: false }) : ''


const CASES: UpdateCase[] = [
  defaultUpdateCase(),
  { ...defaultUpdateCase(), manifestSignatureOk: false, sessionActive: true, metered: true },
  { ...defaultUpdateCase(), updateKind: 'security', channel: 'nightly', failuresInARow: 5 },
  {
    ...defaultUpdateCase(),
    updateKind: 'critical-security',
    certDaysRemaining: 10,
    offeredVersion: 3,
  },
]

/** Latin words of three letters or more, once the isolated tokens and the unit names are taken out. */
function strayEnglish(text: string): string[] {
  const stripped = text.replace(/\u2068[^\u2069]*\u2069/g, '')
  return (stripped.match(/[A-Za-z]{3,}/g) ?? []).filter((w) => !['MB', 'KB'].includes(w))
}

describe('the update facts in Arabic', () => {
  it('say the same things as the English, line for line', () => {
    for (const input of CASES) {
      expect(updateFacts(input, AR, 'ar').map((f) => f.key)).toEqual(
        updateFacts(input, EN, 'en').map((f) => f.key),
      )
    }
    expect(standingUpdateRules(AR, 'ar').map((f) => f.key)).toEqual(
      standingUpdateRules(EN, 'en').map((f) => f.key),
    )
  })

  it('leave no English sentence or state name behind in a label or a value', () => {
    for (const input of CASES)
      for (const fact of [...updateFacts(input, AR, 'ar'), ...standingUpdateRules(AR, 'ar')]) {
        expect(labelOf(fact), fact.key).toMatch(/[\u0600-\u06FF]/)
        expect(sayOf(fact), fact.key).toMatch(/[\u0600-\u06FF]/)
        expect(strayEnglish(labelOf(fact)), `label of ${fact.key}`).toEqual([])
        expect(strayEnglish(sayOf(fact)), `value of ${fact.key}`).toEqual([])
      }
  })

  it('keeps the rule ids as they are, so a support report still names the rule', () => {
    const ar = updateFacts(defaultUpdateCase(), AR, 'ar')
    const en = updateFacts(defaultUpdateCase(), EN, 'en')
    expect(ar.map((f) => f.rule)).toEqual(en.map((f) => f.rule))
  })

  it('English output is unchanged when no language is given', () => {
    expect(updateFacts(defaultUpdateCase(), EN)).toEqual(updateFacts(defaultUpdateCase(), EN, 'en'))
    expect(updateSummary(defaultUpdateCase(), EN)).toContain(
      'What the platform layer decides about an update',
    )
  })
})
