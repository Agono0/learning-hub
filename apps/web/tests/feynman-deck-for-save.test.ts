/**
 * Which deck a suggested card is saved into, and the answer when there is none (#2953 census row).
 *
 * The page used to save into `decks[0]` and fall back to deck id 1. When the deck read had failed there
 * was no `decks[0]`, so the card went into deck 1 - a deck the person never chose. The refusal is the
 * fix: no deck means no save.
 */
import { describe, expect, it } from 'vitest'
import { deckForSave } from '../src/lib/feynman-save'

describe('deckForSave', () => {
  it('refuses when the deck list never answered', () => {
    expect(deckForSave('', undefined)).toBeNull()
  })

  it('refuses when the deck list answered with nothing in it', () => {
    expect(deckForSave('', [])).toBeNull()
  })

  it('uses the first deck when the list answered and none was chosen', () => {
    expect(deckForSave('', [{ id: 7 }, { id: 9 }])).toBe(7)
  })

  it('uses the deck the person chose', () => {
    expect(deckForSave(9, [{ id: 7 }, { id: 9 }])).toBe(9)
  })
})
