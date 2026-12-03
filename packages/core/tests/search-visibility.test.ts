/**
 * Permission filtering before results leave the server (spec 09 COL-121): a hidden result is
 * dropped rather than redacted, the count reflects what the reader may read, block visibility is
 * per result, paging happens after filtering, and a revoked result opens with a permission message.
 */
import { describe, expect, it } from 'vitest'
import {
  REVOKED_RESULT_MESSAGE_ID,
  filterLogLine,
  openOutcome,
  visibleCount,
  visiblePage,
  visibleResults,
} from '../src/search/visibility'

const MARKER = 'gamboge-marker-9f2'

const results = [
  { id: 'r1', pageId: 'p-open', blockId: 'b1', snippet: `open block ${MARKER}` },
  { id: 'r2', pageId: 'p-open', blockId: 'b-hidden', snippet: `hidden block ${MARKER}` },
  { id: 'r3', pageId: 'p-secret', blockId: 'b9', snippet: `secret page ${MARKER}` },
  { id: 'r4', pageId: null, blockId: null, snippet: `library note ${MARKER}` },
]

const access = {
  canReadPage: (pageId: string) => pageId !== 'p-secret',
  canReadBlock: (_pageId: string, blockId: string) => blockId !== 'b-hidden',
}

describe('the filter', () => {
  it('drops a hidden block and a page the reader cannot open, and keeps the rest', () => {
    expect(visibleResults(results, access).map((r) => r.id)).toEqual(['r1', 'r4'])
  })

  it('never sends a hidden result as a redacted placeholder', () => {
    const body = JSON.stringify({ hits: visibleResults(results, access) })
    expect(body).not.toContain('b-hidden')
    expect(body).not.toContain('p-secret')
    expect(body).not.toContain('redacted')
  })

  it('counts only what the reader may read', () => {
    expect(visibleCount(results, access)).toBe(2)
    expect(visibleCount(results, { canReadPage: () => false })).toBe(1)
  })

  it('applies block visibility per result, not per page', () => {
    const pageOnly = visibleResults(results, { canReadPage: (id) => id !== 'p-secret' })
    expect(pageOnly.map((r) => r.id)).toEqual(['r1', 'r2', 'r4'])
  })

  it('keeps a result that belongs to no page, such as a library note', () => {
    expect(visibleResults([{ id: 'only' }], { canReadPage: () => false })).toHaveLength(1)
  })
})

describe('paging', () => {
  it('pages after filtering so a page is not half empty', () => {
    const page = visiblePage(results, access, { limit: 2 })
    expect(page.results.map((r) => r.id)).toEqual(['r1', 'r4'])
    expect(page.total).toBe(2)
    expect(page.hasMore).toBe(false)
    expect(page.nextOffset).toBeNull()
  })

  it('reports the next offset while more readable rows remain', () => {
    const page = visiblePage(results, access, { limit: 1 })
    expect(page.results.map((r) => r.id)).toEqual(['r1'])
    expect(page.hasMore).toBe(true)
    expect(page.nextOffset).toBe(1)
  })

  it('sorts after filtering when a comparator is given', () => {
    const page = visiblePage(results, access, { limit: 10 }, (a, b) => a.id.localeCompare(b.id))
    expect(page.results.map((r) => r.id)).toEqual(['r1', 'r4'])
  })
})

describe('a revoked result', () => {
  it('opens with a permission message rather than a blank page', () => {
    expect(openOutcome({ stillReadable: false })).toEqual({
      kind: 'permission',
      messageId: REVOKED_RESULT_MESSAGE_ID,
    })
    expect(openOutcome({ stillReadable: true })).toEqual({ kind: 'open' })
  })
})

describe('the log line', () => {
  it('records a count and nothing that could leak', () => {
    const line = filterLogLine({ filteredCount: 2 })
    expect(line).toEqual({ action: 'search.filtered', filteredCount: 2 })
    expect(JSON.stringify(line)).not.toContain(MARKER)
  })
})
