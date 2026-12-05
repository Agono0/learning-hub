/**
 * Workspace link health counts (spec 05.17, KNW-314).
 */
import { describe, expect, it } from 'vitest'
import {
  LINK_HEALTH_HREFS,
  LINK_HEALTH_KEYS,
  canSeeLinkHealth,
  linkHealthRows,
} from '../src/links/link-health'
import type { LinkHealthRole } from '../src/links/link-health'
import { attachSuggestions, MAX_DEAD_END_SUGGESTIONS } from '../src/links/dead-ends'

const counts = { brokenLinks: 3, orphans: 7, deadEnds: 0, unlinkedMentions: 12 }

describe('linkHealthRows', () => {
  it('shows the four counts in panel order with their lists and compute time', () => {
    const rows = linkHealthRows({ counts, computedAt: 1000 })
    expect(rows.map((r) => r.key)).toEqual([...LINK_HEALTH_KEYS])
    expect(rows.map((r) => r.href)).toEqual(LINK_HEALTH_KEYS.map((k) => LINK_HEALTH_HREFS[k]))
    expect(rows.every((r) => r.count === counts[r.key] && r.computedAt === 1000)).toBe(true)
  })

  it('marks a count over its admin target and nothing when no target is set', () => {
    const rows = linkHealthRows({ counts, computedAt: 1000, targets: { orphans: 5 } })
    expect(rows.find((r) => r.key === 'orphans')?.overTarget).toBe(true)
    expect(rows.find((r) => r.key === 'brokenLinks')?.overTarget).toBe(false)
    expect(rows.find((r) => r.key === 'deadEnds')?.overTarget).toBe(false)
  })

  it('is visible to members with edit rights only', () => {
    const editors: LinkHealthRole[] = ['owner', 'admin', 'editor']
    const others: LinkHealthRole[] = ['commenter', 'viewer', 'guest']
    expect(editors.map(canSeeLinkHealth)).toEqual([true, true, true])
    expect(others.map(canSeeLinkHealth)).toEqual([false, false, false])
  })
})

describe('attachSuggestions', () => {
  it('caps suggestions at five per row', () => {
    const rows = [{ id: 'a', title: 'A', spaceId: 'w1', createdAt: 1, incoming: 0 }]
    const out = attachSuggestions(rows, () =>
      Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, title: `S${i}` })),
    )
    expect(out[0].suggestions).toHaveLength(MAX_DEAD_END_SUGGESTIONS)
    expect(out[0].incoming).toBe(0)
  })
})
