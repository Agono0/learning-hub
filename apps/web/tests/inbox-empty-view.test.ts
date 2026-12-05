/**
 * The empty inbox's four endings (spec 17.14, ITG-007).
 *
 * Rendered from states the rules module produces, so the sentence and the arithmetic are checked
 * where a reader sees them and in one place each.
 */
import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { inboxEmptyState, type InboxCounts } from '@learning-hub/core/capture/inbox-empty'
import { InboxEmpty } from '../src/components/capture/InboxEmpty'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { ar as wholeAr } from '@learning-hub/core/i18n/catalogs/ar'

/** The lane's own keys, so a key that leaves the catalog fails here instead of being typed twice. */
const K = Object.fromEntries(Object.keys(wholeAr).map((k) => [k, k])) as Record<string, string>

const counts = (over: Partial<InboxCounts> = {}): InboxCounts => ({
  new: 0,
  accepted: 0,
  deferred: 0,
  discarded: 0,
  clearedToday: 0,
  ...over,
})

const en = createTranslator('en').t

const html = (over: Parameters<typeof inboxEmptyState>[0], onClearFilters?: () => void) =>
  renderToStaticMarkup(
    createElement(InboxEmpty, { state: inboxEmptyState(over), t: en, onClearFilters }),
  )

describe('InboxEmpty', () => {
  it('renders nothing while loading', () => {
    expect(html({ loading: true, filterActive: false, counts: counts() })).toBe('')
  })

  it('explains the inbox on a first visit', () => {
    const out = html({ loading: false, filterActive: false, counts: counts() })
    expect(out).toContain('This is your inbox.')
    expect(out).toContain('the quick HUD')
  })

  it('names what was cleared today and the next deferred item', () => {
    const out = html({
      loading: false,
      filterActive: false,
      counts: counts({ accepted: 3, discarded: 1, deferred: 2, clearedToday: 4 }),
      nextDeferred: { title: 'Read the PDF', date: '2026-12-05' },
    })
    expect(out).toContain('Cleared 4 today.')
    expect(out).toContain('2 deferred')
    // The title and the date are wrapped in LRI/PDI so an RTL page cannot reorder them.
    expect(out).toContain('Next: \u2066Read the PDF\u2069 on \u20662026-12-05\u2069.')
  })

  it('offers to clear filters when the inbox is only filtered', () => {
    const out = html(
      { loading: false, filterActive: true, counts: counts({ accepted: 4, clearedToday: 4 }) },
      () => {},
    )
    expect(out).toContain('Nothing matches these filters.')
    expect(out).toContain('Clear filters')
  })

  it('renders the Arabic copy in Arabic, with the date kept in its own order', () => {
    const ar = createTranslator('ar').t
    const out = renderToStaticMarkup(
      createElement(InboxEmpty, {
        state: inboxEmptyState({
          loading: false,
          filterActive: false,
          counts: counts({ accepted: 3, deferred: 2, clearedToday: 4 }),
          nextDeferred: { title: 'Read the PDF', date: '2026-12-05' },
        }),
        t: ar,
      }),
    )
    // The expected sentence comes from the catalog, not from a string typed here: the formatter
    // wraps the count in bidi isolates (U+2068/U+2069) so an RTL line keeps its number in place,
    // so both sides are compared with those isolates stripped.
    const strip = (v: string) => v.replace(/[\u2068\u2069]/g, '')
    const expected = createTranslator('ar', { ar: wholeAr }).t(
      K['l6.inboxEmpty.cleared.title']!,
      {
      count: 4,
    })
    expect(strip(out)).toContain(strip(expected))
    expect(out).toContain('\u20662026-12-05\u2069')
  })
})
