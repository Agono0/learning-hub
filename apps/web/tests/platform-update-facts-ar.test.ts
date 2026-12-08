import { describe, expect, it } from 'vitest'
import {
  defaultUpdateCase,
  standingUpdateRules,
  updateFacts,
  updateSummary,
  type UpdateCase,
} from '@/lib/platform-update-facts'
import { createTranslator } from '@learning-hub/core/i18n/index'

const en = createTranslator('en')
const ar = createTranslator('ar')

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
      expect(updateFacts(input, ar).map((f) => f.key)).toEqual(
        updateFacts(input, en).map((f) => f.key),
      )
    }
    expect(standingUpdateRules(ar).map((f) => f.key)).toEqual(
      standingUpdateRules(en).map((f) => f.key),
    )
  })

  it('leave no English sentence or state name behind in a label or a value', () => {
    for (const input of CASES)
      for (const fact of [...updateFacts(input, ar), ...standingUpdateRules(ar)]) {
        expect(fact.label, fact.key).toMatch(/[\u0600-\u06FF]/)
        expect(fact.value, fact.key).toMatch(/[\u0600-\u06FF]/)
        expect(strayEnglish(fact.label), `label of ${fact.key}`).toEqual([])
        expect(strayEnglish(fact.value), `value of ${fact.key}`).toEqual([])
      }
  })

  it('keeps the rule ids as they are, so a support report still names the rule', () => {
    const ar = updateFacts(defaultUpdateCase(), 'ar')
    const en = updateFacts(defaultUpdateCase(), 'en')
    expect(ar.map((f) => f.rule)).toEqual(en.map((f) => f.rule))
  })

  it('English output is unchanged when no language is given', () => {
    expect(updateFacts(defaultUpdateCase())).toEqual(updateFacts(defaultUpdateCase(), 'en'))
    expect(updateSummary(defaultUpdateCase(), ar)).toContain(
      'What the platform layer decides about an update',
    )
  })
})
