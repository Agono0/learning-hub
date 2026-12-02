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

const counts = (over: Partial<InboxCounts> = {}): InboxCounts => ({
  new: 0,
  accepted: 0,
  deferred: 0,
  discarded: 0,
  clearedToday: 0,
  ...over,
})

const html = (over: Parameters<typeof inboxEmptyState>[0], onClearFilters?: () => void) =>
  renderToStaticMarkup(createElement(InboxEmpty, { state: inboxEmptyState(over), onClearFilters }))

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
    expect(out).toContain('Next: Read the PDF on 2026-12-05.')
  })

  it('offers to clear filters when the inbox is only filtered', () => {
    const out = html(
      { loading: false, filterActive: true, counts: counts({ accepted: 4, clearedToday: 4 }) },
      () => {},
    )
    expect(out).toContain('Nothing matches these filters.')
    expect(out).toContain('Clear filters')
  })
})
