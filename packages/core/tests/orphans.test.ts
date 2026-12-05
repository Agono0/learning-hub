/**
 * Orphan pages (spec 05.17, KNW-312).
 */
import { describe, expect, it } from 'vitest'
import { ORPHAN_GRACE_MS, exemptionReason, findOrphans } from '../src/links/orphans'
import type { PageFacts } from '../src/links/orphans'

const now = Date.UTC(2026, 11, 2)
const old = now - 30 * 24 * 60 * 60 * 1000

const page = (over: Partial<PageFacts> & { id: string }): PageFacts => ({
  title: over.id.toUpperCase(),
  spaceId: 'w1',
  createdAt: old,
  ...over,
})

describe('findOrphans', () => {
  it('lists a page nothing links to, oldest first', () => {
    const pages = [
      page({ id: 'b', createdAt: old + 1000 }),
      page({ id: 'a', createdAt: old }),
      page({ id: 'c', createdAt: old }),
    ]
    const out = findOrphans(pages, { incoming: ['c'] }, now)
    expect(out.orphans.map((o) => o.id)).toEqual(['a', 'b'])
  })

  it('does not let a parent page or outgoing links rescue a page', () => {
    const pages = [page({ id: 'child', parentId: 'root' }), page({ id: 'links-out' })]
    const out = findOrphans(pages, { incoming: [], outgoing: ['child', 'links-out'] }, now)
    expect(out.orphans.map((o) => o.id)).toEqual(['child', 'links-out'])
  })

  it('exempts daily pages, templates, trashed pages and pages under a day old', () => {
    const pages = [
      page({ id: 'daily', kind: 'daily' }),
      page({ id: 'tmpl', kind: 'template' }),
      page({ id: 'gone', trashedAt: now - 1000 }),
      page({ id: 'fresh', createdAt: now - 1000 }),
    ]
    const out = findOrphans(pages, { incoming: [] }, now)
    expect(out.orphans).toEqual([])
    expect(out.exempt.map((e) => e.reason).sort()).toEqual(['daily', 'new', 'template', 'trashed'])
  })

  it('never shows a page the reader cannot open', () => {
    const out = findOrphans([page({ id: 'secret', readable: false })], { incoming: [] }, now)
    expect(out.orphans).toEqual([])
    expect(out.exempt[0].reason).toBe('unreadable')
  })

  it('keeps the grace period where the spec puts it', () => {
    expect(ORPHAN_GRACE_MS).toBe(24 * 60 * 60 * 1000)
    expect(exemptionReason(page({ id: 'x', createdAt: now - ORPHAN_GRACE_MS + 1 }), now)).toBe(
      'new',
    )
    expect(exemptionReason(page({ id: 'y', createdAt: now - ORPHAN_GRACE_MS }), now)).toBeNull()
  })
})
