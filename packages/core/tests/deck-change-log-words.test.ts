/**
 * A stored deck change line is words, never a catalog key (#3332). The summary is frozen when the
 * row is written, so a key stored once stays a key; the writer must render without relying on the
 * decks lane having been loaded by the caller.
 */
import { describe, expect, it } from 'vitest'
import { DECK_CHANGE_KINDS, changeLine, originLine } from '../src/decks/change-log'
import { en as enHistoryWords } from '../src/i18n/catalogs/lanes/l11b-deck-history'

describe('deck change log words', () => {
  it('renders every kind as a sentence in both locales', () => {
    for (const locale of ['en', 'ar']) {
      for (const kind of DECK_CHANGE_KINDS) {
        const line = changeLine(
          kind,
          { count: 3, source: 'a.apkg', target: 'B', from: 'A', to: 'B', field: 'x' },
          locale,
        )
        expect(line, `${locale} ${kind}`).not.toMatch(/l11b\.history\./)
        expect(line.length).toBeGreaterThan(0)
      }
    }
  })

  it('renders the origin lines as words', () => {
    for (const origin of ['import', 'copy', 'fresh', 'shared'] as const) {
      expect(originLine(origin, { source: 'x', count: 2 })).not.toMatch(/l11b\.history\./)
    }
  })

  it('fills the facts in', () => {
    // The expected sentence comes from the catalog, not from a string typed here, so editing the
    // copy cannot leave this assertion behind.
    const template = enHistoryWords['l11b.history.rename']!
    expect(changeLine('rename', { from: 'Bio', to: 'Biology' })).toBe(
      template.replace('{from}', 'Bio').replace('{to}', 'Biology'),
    )
  })
})
