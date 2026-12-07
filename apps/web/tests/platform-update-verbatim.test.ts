/**
 * The words did not change when they moved (#2743, sixth panel).
 *
 * `platform-update-facts` used to build its sentences inline with a two-language helper. The
 * sentences live in the lane catalog now, so this test holds the output still: the fixture was
 * written by the old implementation over six cases in both languages, and every line the new one
 * renders has to be the same string, character for character - including the digits, the Arabic
 * day agreement and the direction isolates around a Latin token.
 *
 * The fixture is the old output, not an expectation somebody typed. If a sentence here changes,
 * the change is visible in the diff of this test and nowhere else.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import {
  defaultUpdateCase,
  standingUpdateRules,
  updateFacts,
  updateSummary,
  type UpdateCase,
  type UpdateFact,
  type UpdateLang,
} from '@/lib/platform-update-facts'
import fixture from './fixtures/platform-update-verbatim.json'

const TRANSLATORS = {
  en: createTranslator('en', { en: laneEn, ar: laneAr }).t,
  ar: createTranslator('ar', { en: laneEn, ar: laneAr }).t,
}

const CASES: UpdateCase[] = [
  defaultUpdateCase(),
  { ...defaultUpdateCase(), manifestSignatureOk: false, sessionActive: true, metered: true },
  { ...defaultUpdateCase(), updateKind: 'security', channel: 'nightly', failuresInARow: 5 },
  { ...defaultUpdateCase(), updateKind: 'critical-security', certDaysRemaining: 10, offeredVersion: 3 },
  { ...defaultUpdateCase(), refetchesSoFar: 2, deltaApplies: false, fileHashesOk: false, deferralAgeDays: 30 },
  { ...defaultUpdateCase(), enterpriseDisablesDeferral: true, runningVersion: 7, offeredVersion: 6 },
]

/** The old shape: a line is a label and a value, already in words. */
const rendered = (fact: UpdateFact, lang: UpdateLang) => {
  const t = TRANSLATORS[lang].bind(TRANSLATORS[lang])
  return {
    key: fact.key,
    group: fact.group,
    label: t(fact.labelKey, fact.params, { isolate: false }),
    value: t(fact.valueKey, fact.params, { isolate: false }),
    rule: fact.rule,
  }
}

describe('the updates panel, in the words it shipped', () => {
  for (const lang of ['en', 'ar'] as const) {
    const t = TRANSLATORS[lang].bind(TRANSLATORS[lang])
    const expected = (fixture as Record<UpdateLang, Array<{
      facts: unknown[]
      standing: unknown[]
      summary: string
    }>>)[lang]

    it(`renders every line of every case unchanged in ${lang}`, () => {
      const got = CASES.map((input) => ({
        facts: updateFacts(input, t, lang).map((fact) => rendered(fact, lang)),
        standing: standingUpdateRules(t, lang).map((fact) => rendered(fact, lang)),
        summary: updateSummary(input, t, lang),
      }))
      expect(got).toEqual(expected)
    })
  }

  it('is the same output the fixture was taken from, not an empty comparison', () => {
    expect((fixture as { en: unknown[] }).en.length).toBe(CASES.length)
    expect((fixture as { ar: unknown[] }).ar.length).toBe(CASES.length)
  })
})
