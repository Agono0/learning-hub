/**
 * Takedown, appeal and restore (spec 07.03 MKT-205).
 */
import { describe, expect, it } from 'vitest'
import {
  APPEAL_MAX_CHARS,
  APPEAL_WINDOW_MS,
  appealProblem,
  mayDecideAppeal,
  NOTE_MIN_CHARS,
  restore,
  retentionCutoff,
  RETENTION_MS,
  TAKEDOWN_REASON_LABEL_KEY,
  TAKEDOWN_REASONS,
  takedownProblem,
} from '../src/online/moderation'

const now = 1_700_000_000_000

describe('taking an item down (MKT-205 rule 1)', () => {
  it('offers policy reasons with label keys', () => {
    expect(TAKEDOWN_REASONS.length).toBeGreaterThan(3)
    for (const reason of TAKEDOWN_REASONS) {
      expect(TAKEDOWN_REASON_LABEL_KEY[reason]).toMatch(/^marketplace\.takedown\./)
    }
  })

  it('needs a reason from the list and a note of twenty characters', () => {
    expect(takedownProblem({ reason: 'spam' as never, note: 'x'.repeat(30) })).toBe(
      'reason_required',
    )
    expect(takedownProblem({ reason: 'copyright', note: 'short' })).toBe('note_too_short')
    expect(takedownProblem({ reason: 'copyright', note: 'x'.repeat(NOTE_MIN_CHARS) })).toBeNull()
  })
})

describe('appealing (MKT-205 rules 3 to 5)', () => {
  it('refuses an appeal past thirty days', () => {
    const appeal = { text: 'It is my own design', at: now, appealOf: now - APPEAL_WINDOW_MS - 1 }
    expect(appealProblem(appeal, [], 'item-1', now)).toBe('window_closed')
  })

  it('allows one appeal only', () => {
    const appeal = { text: 'Mine', at: now, appealOf: now - 1000 }
    expect(appealProblem(appeal, [], 'item-1', now)).toBeNull()
    expect(appealProblem(appeal, [{ itemId: 'item-1', appealOf: now - 1000 }], 'item-1', now)).toBe(
      'already_appealed',
    )
  })

  it('caps the appeal text', () => {
    const appeal = { text: 'x'.repeat(APPEAL_MAX_CHARS + 1), at: now, appealOf: now - 1000 }
    expect(appealProblem(appeal, [], 'item-1', now)).toBe('too_long')
  })

  it('needs a different reviewer to decide', () => {
    expect(mayDecideAppeal('rev-2', 'rev-1')).toBe(true)
    expect(mayDecideAppeal('rev-1', 'rev-1')).toBe(false)
  })
})

describe('restoring and retention (MKT-205 rules 6, 7)', () => {
  it('keeps the id, ratings and installs of a restored item', () => {
    const restored = restore({ itemId: 'item-1', ratingCount: 12, installCount: 40 }, now)
    expect(restored).toEqual({
      itemId: 'item-1',
      ratingCount: 12,
      installCount: 40,
      restoredAt: now,
    })
  })

  it('keeps the audit record for a year', () => {
    expect(retentionCutoff(now)).toBe(now - RETENTION_MS)
  })
})
