import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { TIP_WORDINGS, tipBodyKey, tipTitleKey } from '../src/tips/prefs'

/**
 * The arena tip card asks the catalog for a title and one body per wording, by id
 * (`ArenaCoachMarks` step ids). A key that is not in the catalog renders as the key
 * itself, which is what #5232 found: four of the five steps had no title and six of
 * the ten bodies were missing in both locales, so a first visit read `tips.crit.title`.
 */
const STEP_IDS = ['duel', 'guardian', 'crit', 'shield', 'boss'] as const

describe('arena coach mark copy', () => {
  for (const locale of ['en', 'ar'] as const) {
    const { t } = createTranslator(locale)
    it(`${locale}: every step has a title and a body in each wording`, () => {
      for (const id of STEP_IDS) {
        const titleKey = tipTitleKey(id)
        expect(t(titleKey), titleKey).not.toBe(titleKey)
        for (const wording of TIP_WORDINGS) {
          const bodyKey = tipBodyKey(id, wording)
          expect(t(bodyKey), bodyKey).not.toBe(bodyKey)
        }
      }
    })
  }
})
