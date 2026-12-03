import { describe, expect, it } from 'vitest'
import type { StatLink, StatPage } from '../src/knowledge-graph/link-stats'
import { badgeText, computeLinkCounts, countCell, sortByIncoming } from '../src/knowledge/counts'

const page = (id: string, deletedAt: number | null = null): StatPage => ({
  id,
  title: id,
  parentId: null,
  deletedAt,
})
const link = (
  from: string,
  to: string,
  linkType: StatLink['linkType'] = 'link',
  unresolved = false,
): StatLink => ({ sourcePageId: from, targetPageId: to, linkType, context: '', unresolved })

describe('computeLinkCounts', () => {
  const pages = [page('a'), page('b'), page('c'), page('t', 1)]
  it('counts distinct source and target pages, not occurrences', () => {
    const links = [link('b', 'a'), link('b', 'a'), link('c', 'a', 'embed'), link('a', 'b')]
    const [a] = computeLinkCounts(['a'], pages, links)
    expect(a).toMatchObject({ in: 2, out: 1 })
    expect(a?.inByKind).toEqual({ link: 1, embed: 1, mention: 0 })
  })
  it('ignores self links, trashed pages and unresolved links', () => {
    const links = [
      link('a', 'a'),
      link('t', 'a'),
      link('a', 't'),
      link('b', 'a', 'link', true),
      link('a', ''),
    ]
    expect(computeLinkCounts(['a'], pages, links)[0]).toMatchObject({ in: 0, out: 0 })
  })
  it('gives zeros to a trashed or unknown page and keeps the order asked', () => {
    const out = computeLinkCounts(['t', 'zzz', 'b'], pages, [link('a', 'b')])
    expect(out.map((c) => [c.pageId, c.in])).toEqual([
      ['t', 0],
      ['zzz', 0],
      ['b', 1],
    ])
  })
  it('counts one source once per kind and once in the total', () => {
    const [a] = computeLinkCounts(['a'], pages, [link('b', 'a'), link('b', 'a', 'mention')])
    expect(a?.in).toBe(1)
    expect(a?.inByKind).toEqual({ link: 1, embed: 0, mention: 1 })
  })
})

describe('display', () => {
  it('shows a dash for zero and 999+ above 999', () => {
    expect(countCell(0)).toBe('–')
    expect(countCell(7)).toBe('7')
    expect(countCell(999)).toBe('999')
    expect(countCell(1000)).toBe('999+')
  })
  it('hides the badge at zero', () => {
    expect(badgeText(0)).toBeNull()
    expect(badgeText(3)).toBe('3')
  })
  it('sorts by incoming, then title', () => {
    const rows = [
      { title: 'b', in: 1 },
      { title: 'a', in: 1 },
      { title: 'c', in: 5 },
    ]
    expect(sortByIncoming(rows).map((r) => r.title)).toEqual(['c', 'a', 'b'])
  })
})
