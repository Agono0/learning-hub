import { describe, expect, it } from 'vitest'
import { familyOf } from '../src/server/handlers/diagnostics/capacity/space-view'

describe('familyOf', () => {
  it('puts the forever-growing tables in append-only-events', () => {
    for (const table of ['revlog', 'xp_events', 'elo_events']) {
      expect(familyOf(table)).toBe('append-only-events')
    }
  })
  it('names the rebuildable search index and falls back to rest', () => {
    expect(familyOf('notes_fts')).toBe('full-text')
    expect(familyOf('something_unrelated')).toBe('rest')
  })
  it('groups cards, notes and decks together', () => {
    expect(familyOf('cards')).toBe('cards-and-notes')
    expect(familyOf('decks')).toBe('cards-and-notes')
  })
})
