/**
 * One pass for the workspace link health panel (spec 05.17, KNW-314).
 */
import { describe, expect, it } from 'vitest'
import { scanLinkHealth } from '../src/links/health-scan'

const now = Date.UTC(2026, 11, 2)
const old = now - 30 * 24 * 60 * 60 * 1000
const page = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  title: id.toUpperCase(),
  spaceId: 'w1',
  createdAt: old,
  wordCount: 40,
  ...over,
})

describe('scanLinkHealth', () => {
  it('counts orphans and dead ends from the same page set and stamps one time', () => {
    const out = scanLinkHealth({
      pages: [page('a'), page('b'), page('linked')],
      links: { incoming: ['linked'], outgoing: ['linked'], incomingCount: [['linked', 1]] },
      brokenLinks: 2,
      unlinkedMentions: 5,
      now,
    })
    const byKey = Object.fromEntries(out.rows.map((r) => [r.key, r.count]))
    expect(byKey).toEqual({ brokenLinks: 2, orphans: 2, deadEnds: 2, unlinkedMentions: 5 })
    expect(out.rows.every((r) => r.computedAt === out.computedAt)).toBe(true)
  })

  it('leaves exempt pages out of the counts', () => {
    const out = scanLinkHealth({
      pages: [
        page('stub', { wordCount: 3 }),
        page('fresh', { createdAt: now - 1000 }),
        page('real'),
      ],
      links: { incoming: [], outgoing: [], incomingCount: [] },
      brokenLinks: 0,
      unlinkedMentions: 0,
      now,
    })
    const byKey = Object.fromEntries(out.rows.map((r) => [r.key, r.count]))
    // A stub is still an orphan: the word rule belongs to dead ends only.
    expect(byKey.orphans).toBe(2)
    // The 24 hour grace is an orphan rule only; the fresh page is a dead end.
    expect(byKey.deadEnds).toBe(2)
  })
})
