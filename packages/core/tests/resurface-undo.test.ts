import { describe, expect, it } from 'vitest'
import {
  SEEN_MIN_MS,
  UNDO_WINDOW_MS,
  announced,
  countsAsSeen,
  discardOffer,
  settle,
  snapshot,
  undoDiscard,
} from '../src/resurface/undo'
import { resurfaceSeen, triageUpdate, type HighlightRow } from '../src/reading'

const now = new Date('2026-12-02T09:00:00Z')
const later = now.getTime() + 1000

function row(over: Partial<HighlightRow> = {}): HighlightRow {
  return { id: 1, sourceId: 1, text: 'a highlight', strength: 0.5, triaged: 0, ...over }
}

describe('keep, discard and passive seen (18.68 HLX-002)', () => {
  it('keep caps at 1', () => {
    expect(triageUpdate(row({ strength: 0.9 }), 'keep', now).strength).toBe(1)
  })

  it('discard_0_6_gives_0_15', () => {
    expect(triageUpdate(row({ strength: 0.6 }), 'discard', now).strength).toBe(0.15)
  })

  it('seen at 0.5 gives 0.55 and leaves triage alone', () => {
    const seen = resurfaceSeen(row({ strength: 0.5, triaged: 1 }), now)
    expect(seen.strength).toBeCloseTo(0.55, 10)
    expect(seen.triaged).toBe(1)
  })

  it('undo restores the old three fields exactly', () => {
    const before = row({ strength: 0.6, triaged: 1, lastReviewedAt: '2026-11-01T09:00:00Z' })
    const offer = discardOffer(snapshot(before), later)
    expect(undoDiscard(offer, later + 1)).toEqual({
      id: 1,
      strength: 0.6,
      triaged: 1,
      lastReviewedAt: '2026-11-01T09:00:00Z',
    })
  })

  it('the undo offer ends after ten seconds', () => {
    const offer = discardOffer(snapshot(row()), later)
    expect(offer.expiresAt - later).toBe(UNDO_WINDOW_MS)
    expect(undoDiscard(offer, later + UNDO_WINDOW_MS)).not.toBeNull()
    expect(undoDiscard(offer, later + UNDO_WINDOW_MS + 1)).toBeNull()
  })

  it('seen_3s_threshold', () => {
    expect(SEEN_MIN_MS).toBe(3_000)
    expect(countsAsSeen(2_999)).toBe(false)
    expect(countsAsSeen(3_000)).toBe(true)
  })

  it('failed_write_keeps_item', () => {
    const queue = [{ id: 1 }, { id: 2 }]
    expect(settle(queue, 1, 'failed')).toBe(queue)
    expect(settle(queue, 1, 'ok')).toEqual([{ id: 2 }])
  })

  it('announces the decision, and that undo is available after a discard', () => {
    expect(announced('keep')).toBe('l7d.resurface.kept')
    expect(announced('discard')).toBe('l7d.resurface.discarded')
  })
})
