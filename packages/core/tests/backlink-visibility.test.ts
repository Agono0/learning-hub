/**
 * A backlink never names a page the reader cannot open (spec 11 PRM-037 rules 1, 3 and 5).
 *
 * `pageBacklinks` is pure and takes the pages the reader may see as a set, so the filter happens
 * before grouping: an unreadable source contributes no group, no title, no context, no id, and the
 * total counts only what the reader can see. Without the set the function behaves exactly as before,
 * which is what every other caller relies on.
 */
import { describe, expect, it } from 'vitest'
import { pageBacklinks, type StatLink, type StatPage } from '../src/knowledge-graph/link-stats'

const pages: StatPage[] = [
  { id: 'target', title: 'Target', parentId: null, deletedAt: null },
  { id: 'open-source', title: 'Open source', parentId: null, deletedAt: null },
  { id: 'hidden-source', title: 'Salary review', parentId: null, deletedAt: null },
]
const links: StatLink[] = [
  {
    sourcePageId: 'open-source',
    targetPageId: 'target',
    linkType: 'link',
    context: 'see target',
    unresolved: false,
  },
  {
    sourcePageId: 'hidden-source',
    targetPageId: 'target',
    linkType: 'mention',
    context: 'the target page',
    unresolved: false,
  },
]

describe('backlink visibility', () => {
  it('returns every source when no reader is given', () => {
    const result = pageBacklinks('target', pages, links)
    expect(result.total).toBe(2)
    expect(result.items.map((item) => item.sourcePageId).sort()).toEqual([
      'hidden-source',
      'open-source',
    ])
  })

  it('drops an unreadable source entirely: no group, no title, no context, no id', () => {
    const result = pageBacklinks('target', pages, links, {
      visibleSourceIds: new Set(['open-source']),
    })
    expect(result.total).toBe(1)
    expect(result.items).toHaveLength(1)
    expect(result.items[0]!.sourcePageId).toBe('open-source')
    const serialized = JSON.stringify(result)
    expect(serialized).not.toContain('hidden-source')
    expect(serialized).not.toContain('Salary review')
    expect(serialized).not.toContain('the target page')
  })

  it('answers an empty page, not an error, when the reader can see none of the sources', () => {
    const result = pageBacklinks('target', pages, links, { visibleSourceIds: new Set() })
    expect(result.total).toBe(0)
    expect(result.items).toEqual([])
  })
})
