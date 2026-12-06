import { describe, expect, it } from 'vitest'
import {
  BROWSER_PAGE_DEFAULT,
  BROWSER_PAGE_MAX,
  describeFilter,
  filterKey,
  matchesText,
  pageCandidates,
  parseBrowserFilter,
  type BrowserCandidate,
  type BrowserFilter,
} from '../src/browser/filters'

const params = (query: string) => new URLSearchParams(query)

function filterOf(query: string): BrowserFilter {
  const parsed = parseBrowserFilter(params(query))
  if (!parsed.ok) throw new Error(`expected a filter, got ${parsed.reason} ${parsed.detail}`)
  return parsed.filter
}

const row = (id: number, extra: Partial<BrowserCandidate> = {}): BrowserCandidate => ({
  id,
  text: `card ${id}`,
  due: '2026-12-10T00:00:00.000Z',
  createdAt: '2026-12-01T00:00:00.000Z',
  ...extra,
})

describe('the browser refuses to be a table dump (CBR-002 rule 4)', () => {
  it('refuses an empty filter and points at the deck parameter', () => {
    const parsed = parseBrowserFilter(params(''))
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.reason).toBe('empty')
    expect(parsed.detail).toBe('deckId')
  })

  it('refuses a state the card model does not have instead of showing every card', () => {
    const parsed = parseBrowserFilter(params('deckId=3&state=review'))
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.reason).toBe('bad-value')
    expect(parsed.detail).toBe('state')
  })

  it('refuses an unknown sort and names it', () => {
    const parsed = parseBrowserFilter(params('deckId=3&sort=random'))
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.detail).toBe('sort')
  })

  it('accepts any one of the filters on its own', () => {
    for (const query of ['deckId=2', 'tags=biology', 'state=2', 'suspended=true', 'q=mitosis']) {
      expect(parseBrowserFilter(params(query)).ok).toBe(true)
    }
  })
})

describe('the page size is clamped and the clamp is reported (CBR-002 rule 2)', () => {
  it('defaults when no size is asked for', () => {
    expect(filterOf('deckId=1').pageSize).toBe(BROWSER_PAGE_DEFAULT)
  })

  it('clamps an oversize request and says which parameter was clamped', () => {
    const parsed = parseBrowserFilter(params(`deckId=1&pageSize=${BROWSER_PAGE_MAX + 500}`))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.filter.pageSize).toBe(BROWSER_PAGE_MAX)
    expect(parsed.warnings).toEqual(['pageSize'])
  })

  it('treats a negative or non-numeric size as absent, never as "no limit"', () => {
    expect(filterOf('deckId=1&pageSize=-1').pageSize).toBe(BROWSER_PAGE_DEFAULT)
    expect(filterOf('deckId=1&pageSize=abc').pageSize).toBe(BROWSER_PAGE_DEFAULT)
  })
})

describe('paging is stable and ties break by card id (CBR-002 rule 5)', () => {
  const filter = filterOf('deckId=1&sort=text&dir=asc&pageSize=2')

  it('orders by text and breaks a tie by id, so paging cannot skip or duplicate a row', () => {
    const rows = [row(9, { text: 'b' }), row(4, { text: 'a' }), row(7, { text: 'b' })]
    const first = pageCandidates(rows, filter)
    expect(first.page.map((r) => r.id)).toEqual([4, 7])
    const second = pageCandidates(rows, { ...filter, offset: 2 })
    expect(second.page.map((r) => r.id)).toEqual([9])
    expect(first.total).toBe(3)
  })

  it('puts a card with no due date last in either direction', () => {
    const byDue = filterOf('deckId=1&sort=due&dir=asc')
    const rows = [row(1, { due: null }), row(2, { due: '2026-12-02T00:00:00.000Z' })]
    expect(pageCandidates(rows, byDue).page.map((r) => r.id)).toEqual([2, 1])
    expect(pageCandidates(rows, { ...byDue, dir: 'desc' }).page.map((r) => r.id)).toEqual([2, 1])
  })

  it('counts the filtered set, not the page', () => {
    const rows = Array.from({ length: 9 }, (_, i) => row(i + 1))
    const paged = pageCandidates(rows, filterOf('deckId=1&pageSize=3'))
    expect(paged.page).toHaveLength(3)
    expect(paged.total).toBe(9)
  })
})

describe('text matching follows the shared search normalizer (CBR-001 rule 6)', () => {
  it('matches a plain word inside the row text', () => {
    expect(matchesText('Mitosis has four phases', 'phases')).toBe(true)
    expect(matchesText('Mitosis has four phases', 'meiosis')).toBe(false)
  })

  it('requires every word, in any order', () => {
    expect(matchesText('Mitosis has four phases', 'four mitosis')).toBe(true)
    expect(matchesText('Mitosis has four phases', 'four meiosis')).toBe(false)
  })

  it('finds Arabic text written with diacritics from a query without them', () => {
    expect(matchesText('الانقسام المُتَسَاوِي', 'المتساوي')).toBe(true)
  })

  it('keeps the total honest when the read was truncated', () => {
    const rows = [row(1, { text: 'alpha' }), row(2, { text: 'beta' })]
    const paged = pageCandidates(rows, filterOf('q=alpha'), { truncated: true })
    expect(paged.total).toBe(1)
    expect(paged.truncated).toBe(true)
  })
})

describe('a filter has one identity and one description', () => {
  it('ignores paging and tag order in the key, so an action can prove it ran on the query it previewed', () => {
    const a = filterKey(filterOf('deckId=2&tags=a,b&pageSize=10'))
    const b = filterKey(filterOf('tags=b,a&deckId=2&pageSize=90&offset=40'))
    expect(a).toBe(b)
  })

  it('tells the reader what the total is counting', () => {
    expect(describeFilter(filterOf('deckId=7&state=2&q=mitosis'))).toBe(
      'deck 7, state 2, matching "mitosis"',
    )
  })

  it('names the deck instead of printing its id when the caller has the name', () => {
    expect(describeFilter(filterOf('deckId=7&state=2&q=mitosis'), 'Biology')).toBe(
      'deck Biology, state 2, matching "mitosis"',
    )
    // A name with a space in it is quoted, so it cannot read as two clauses.
    expect(describeFilter(filterOf('deckId=7'), 'Spanish verbs')).toBe('deck "Spanish verbs"')
  })
})
