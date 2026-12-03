import { describe, expect, it } from 'vitest'
import {
  SITE_INDEX_REBUILT,
  indexRebuiltPayload,
  searchSite,
  type SearchDoc,
} from '../src/sites'

const doc = (over: Partial<SearchDoc>): SearchDoc => ({
  slug: 'intro',
  title: 'Introduction',
  body: 'The site starts here.',
  accessRule: null,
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

    expect(result.results.map((r) => r.slug)).toEqual([
      'title-second',
      'body-first',
      'body-third',
    ])
  })
})

describe('site index rebuild event', () => {
  it('carries the site, the page count and the time the editor shows', () => {
    const payload = indexRebuiltPayload('s1', 12, Date.UTC(2026, 11, 3, 1, 2, 3))

    expect(payload.name).toBe(SITE_INDEX_REBUILT)
    expect(payload.data).toEqual({
      siteId: 's1',
      pageCount: 12,
      rebuiltAt: new Date(Date.UTC(2026, 11, 3, 1, 2, 3)).toISOString(),
    })
  })
})
