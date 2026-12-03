import { describe, expect, it } from 'vitest'
import {
  SEARCH_RANK,
  SEARCH_RANK_ORDER,
  SITE_INDEX_REBUILT,
  indexRebuiltPayload,
  normalizeWithOffsets,
  pageDocCount,
  searchSite,
  snippetAround,
  type SearchDoc,
} from '../src/sites'

const doc = (over: Partial<SearchDoc>): SearchDoc => ({
  slug: 'intro',
  title: 'Introduction',
  body: 'The site starts here.',
  accessRule: null,
  ...over,
})

/** An attachment document as the site index writes it. */
const fileDoc = (over: Partial<SearchDoc>): SearchDoc => ({
  slug: 'week-three#blk_1',
  title: 'Week three',
  body: 'Handout.\n\nPricing for the mitochondrion handout.',
  accessRule: null,
  kind: 'attachment',
  pageSlug: 'week-three',
  anchor: 'blk_1',
  attachmentName: 'handout.txt',
  ...over,
})

describe('site search ranking', () => {
  it('ranks a title match above a body match, keeping document order inside each rank', () => {
    const docs = [
      // Listed first, and the query is only in its body.
      doc({ slug: 'body-first', title: 'Getting started', body: 'A note about pricing.' }),
      // Listed second, and the query is in its title.
      doc({ slug: 'title-second', title: 'Pricing', body: 'What each plan costs.' }),
      // Listed third, body match again.
      doc({ slug: 'body-third', title: 'Billing', body: 'Pricing questions go here.' }),
    ]

    const result = searchSite(docs, 'pricing')

    expect(result.results.map((r) => r.slug)).toEqual(['title-second', 'body-first', 'body-third'])
  })

  it('ranks a page body above the text of a file attached to it', () => {
    const docs = [
      fileDoc({ slug: 'file-first#blk_9', pageSlug: 'file-first', anchor: 'blk_9' }),
      doc({ slug: 'page-second', title: 'Billing', body: 'Pricing questions go here.' }),
      doc({ slug: 'page-third', title: 'Pricing', body: 'What each plan costs.' }),
    ]

    const result = searchSite(docs, 'pricing')

    expect(result.results.map((r) => r.slug)).toEqual([
      'page-third',
      'page-second',
      'file-first#blk_9',
    ])
    expect(result.results.map((r) => r.kind)).toEqual(['page', 'page', 'attachment'])
  })

  it('states the rank order once, so no caller re-derives it from the numbers', () => {
    expect(SEARCH_RANK_ORDER).toEqual(['title', 'body', 'attachment'])
    expect(SEARCH_RANK.title).toBeLessThan(SEARCH_RANK.body)
    expect(SEARCH_RANK.body).toBeLessThan(SEARCH_RANK.attachment)
  })

  it('returns where a result opens: the page, the block and the file it came from', () => {
    const result = searchSite([fileDoc({})], 'mitochondrion')
    expect(result.results[0]).toMatchObject({
      kind: 'attachment',
      pageSlug: 'week-three',
      anchor: 'blk_1',
      attachmentName: 'handout.txt',
    })
  })
})

describe('snippets (NAV-002 rule 3)', () => {
  it('cuts a window around the term and reports its range in that window', () => {
    const body = `${'a'.repeat(200)} the mitochondrion is here ${'b'.repeat(200)}`
    const snippet = snippetAround(body, 'mitochondrion')

    expect(snippet).not.toBeNull()
    expect(snippet?.text).toContain('mitochondrion')
    const range = snippet?.highlights[0]
    expect(snippet?.text.slice(range?.start, range?.end)).toBe('mitochondrion')
  })

  it('keeps the highlight on the marked word when the query is typed without marks', () => {
    const body = 'درس اليوم: التَّعْلِيم هو الطريق إلى المعرفة.'
    const snippet = snippetAround(body, 'التعليم')

    expect(snippet).not.toBeNull()
    const range = snippet?.highlights[0]
    // The marked word, not a window shifted left by the number of harakat before it.
    expect(snippet?.text.slice(range?.start, range?.end)).toBe('التَّعْلِيم')
  })

  it('matches through tatweel and highlights the letters that are there', () => {
    const body = 'مقدمة قصيرة ثم تعـــليم للجميع.'
    const snippet = snippetAround(body, 'تعليم')

    const range = snippet?.highlights[0]
    expect(snippet?.text.slice(range?.start, range?.end)).toBe('تعـــليم')
  })

  it('maps every normalized character back to the offset it came from', () => {
    const { normalized, offsets } = normalizeWithOffsets('بَيت')
    expect(normalized).toBe('بيت')
    // The haraka contributed nothing, so the offsets skip it rather than shifting the rest.
    expect(offsets).toEqual([0, 2, 3])
  })

  it('folds the alef family so a bare alef finds every form', () => {
    for (const written of ['أحمد', 'إحمد', 'آحمد', 'ٱحمد', 'احمد']) {
      expect(snippetAround(`اسم ${written} هنا`, 'احمد')).not.toBeNull()
    }
  })

  it('is null when the term is not in the text', () => {
    expect(snippetAround('nothing to see', 'zzz')).toBeNull()
  })
})

describe('counts and narrowing (NAV-002 rules 3, 5 and 9)', () => {
  const docs = [
    doc({ slug: 'page-a', title: 'Pricing', body: 'What each plan costs.' }),
    doc({ slug: 'page-b', title: 'Billing', body: 'Pricing questions go here.' }),
    fileDoc({ slug: 'file-c#blk_1', pageSlug: 'file-c', anchor: 'blk_1' }),
  ]

  it('counts each kind before the limit and says when the list is shorter', () => {
    const result = searchSite(docs, 'pricing', { limit: 1 })
    expect(result.results).toHaveLength(1)
    expect(result.counts).toEqual({ page: 2, attachment: 1, total: 3 })
    expect(result.truncated).toBe(true)
  })

  it('narrows to the kinds asked for, counting only what it kept', () => {
    const files = searchSite(docs, 'pricing', { kinds: ['attachment'] })
    expect(files.results.map((hit) => hit.kind)).toEqual(['attachment'])
    expect(files.counts).toEqual({ page: 0, attachment: 1, total: 1 })
    expect(files.truncated).toBe(false)
  })

  it('does not let a file make a small site big enough for a search box', () => {
    expect(pageDocCount(docs)).toBe(2)
  })
})

describe('site index rebuild event', () => {
  it('carries the site, the page count and the time the editor shows', () => {
    const payload = indexRebuiltPayload('s1', 12, Date.UTC(2026, 11, 3, 1, 2, 3))

    expect(payload.name).toBe(SITE_INDEX_REBUILT)
    expect(payload.data).toEqual({
      siteId: 's1',
      pageCount: 12,
      attachmentCount: 0,
      rebuiltAt: new Date(Date.UTC(2026, 11, 3, 1, 2, 3)).toISOString(),
    })
  })

  it('says how many files the index holds, so the editor can state what search covers', () => {
    const payload = indexRebuiltPayload('s1', 12, Date.UTC(2026, 11, 3, 1, 2, 3), 4)
    expect(payload.data.attachmentCount).toBe(4)
  })
})
