import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DECK_OPTIONS,
  MAX_SIBLING_HOLD_DAYS,
  MIN_SIBLING_HOLD_DAYS,
  mergeDeckOptions,
} from '../src/deck-options/index'
import { en } from '../src/i18n/catalogs/lanes/l6-learning-capture'
import { ar } from '../src/i18n/catalogs/lanes/l6-learning-capture.ar'

/**
 * The sibling-hold error names a lower bound and an upper bound. The lower one used to be a typed
 * "0" inside the sentence, so an Arabic reader got a Western zero in an Arabic-Indic interface
 * (#2320). Both bounds are one exported number each, and both reach the message as placeholders.
 */
describe('the sibling-hold bounds are numbers the copy receives, not digits typed into it', () => {
  it('refuses one day under the lower bound and accepts the bound itself', () => {
    const below = mergeDeckOptions(DEFAULT_DECK_OPTIONS, { siblingHoldDays: MIN_SIBLING_HOLD_DAYS - 1 })
    expect(below.ok).toBe(false)
    const atBound = mergeDeckOptions(DEFAULT_DECK_OPTIONS, { siblingHoldDays: MIN_SIBLING_HOLD_DAYS })
    expect(atBound.ok).toBe(true)
    const overMax = mergeDeckOptions(DEFAULT_DECK_OPTIONS, { siblingHoldDays: MAX_SIBLING_HOLD_DAYS + 1 })
    expect(overMax.ok).toBe(false)
  })

  it('states both bounds as placeholders in the English and the Arabic catalog', () => {
    for (const [locale, catalog] of [
      ['en', en],
      ['ar', ar],
    ] as const) {
      const message = catalog['l6.deckOptions.errHold']
      expect(message, locale).toContain('{min}')
      expect(message, locale).toContain('{max}')
      // A typed digit is what put a Western zero inside an Arabic sentence.
      expect(message, locale).not.toMatch(/[0-9]/)
    }
  })
})
