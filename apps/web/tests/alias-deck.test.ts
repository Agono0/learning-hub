import { describe, expect, it } from 'vitest'
import { aliasDeckFor } from '@/lib/alias-deck'

const decks = [
  { id: 1, name: 'Biology' },
  { id: 2, name: 'Unit 1/Cells' },
  { id: 3, name: 'Biology' },
]

describe('aliasDeckFor (WFD-007 rule 2)', () => {
  it('starts a mailed item on the deck its alias files it under', () => {
    expect(
      aliasDeckFor({ folder: 'Unit 1 Cells', provenance: { surface: 'mail' } }, decks),
    ).toEqual(decks[1])
  })
  it('does nothing for an item that did not come by mail', () => {
    expect(
      aliasDeckFor({ folder: 'Unit 1 Cells', provenance: { surface: 'quick' } }, decks),
    ).toBeNull()
  })
  it('does nothing when two decks share the name or none matches', () => {
    expect(aliasDeckFor({ folder: 'Biology', provenance: { surface: 'mail' } }, decks)).toBeNull()
    expect(aliasDeckFor({ folder: 'Physics', provenance: { surface: 'mail' } }, decks)).toBeNull()
    expect(aliasDeckFor({ folder: null, provenance: { surface: 'mail' } }, decks)).toBeNull()
  })
})
