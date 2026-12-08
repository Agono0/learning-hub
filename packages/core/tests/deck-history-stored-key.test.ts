import { describe, expect, it } from 'vitest'
import { changeLine, storedSummaryKind } from '../src/decks/change-log'

/**
 * #3332. A row written before the change log carried its own words stored the catalog key instead
 * of the rendered line, and `deck_change_log` keeps no `from`, `to`, `source` or `target`, so the
 * sentence cannot be rebuilt by a resolver or by a backfill. What can be rebuilt is the kind.
 */
describe('a stored deck-change line', () => {
  it('recognises the key a row written before the fix stored', () => {
    expect(storedSummaryKind('l11b.history.rename')).toBe('rename')
    expect(storedSummaryKind('l11b.history.moveOut')).toBe('move-out')
    expect(storedSummaryKind('l11b.history.sourceUpdate')).toBe('source-update')
  })

  it('leaves a stored sentence alone', () => {
    const line = changeLine('rename', { from: 'Bio', to: 'Biology' }, 'en')
    expect(line).toBe('Renamed from Bio to Biology')
    expect(storedSummaryKind(line)).toBeNull()
  })

  it('does not treat a key it does not own as one of its own', () => {
    expect(storedSummaryKind('l6d.words.exportNotes')).toBeNull()
    expect(storedSummaryKind('')).toBeNull()
  })
})
