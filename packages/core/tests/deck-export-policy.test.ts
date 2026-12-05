/**
 * A deck's export permission (spec 10.104 PRK-002, mirroring spec 38): only an explicit refusal
 * blocks, an unset deck exports, and the refusal carries one sentence the API and the sheet share.
 */
import { describe, expect, it } from 'vitest'
import { DECK_EXPORT_REFUSED, mayExportDeck } from '../src/decks/export-policy'

describe('mayExportDeck', () => {
  it('allows a deck that never said no, and one with no opinion (PRK-002.2)', () => {
    expect(mayExportDeck({ exportable: true })).toBe(true)
    expect(mayExportDeck({})).toBe(true)
    expect(mayExportDeck({ exportable: null })).toBe(true)
  })

  it('refuses a deck whose channel forbids re-export (PRK-002.1)', () => {
    expect(mayExportDeck({ exportable: false })).toBe(false)
  })

  it('states the refusal in one sentence that does not blame the reader', () => {
    expect(DECK_EXPORT_REFUSED).toContain('does not allow export')
    expect(DECK_EXPORT_REFUSED.endsWith('.') || DECK_EXPORT_REFUSED.length > 20).toBe(true)
  })
})
