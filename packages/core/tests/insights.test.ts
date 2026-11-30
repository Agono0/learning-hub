import { describe, expect, it } from 'vitest'
import {
  DISMISS_QUIET_DAYS,
  INSIGHT_CARD_TYPES,
  MIN_PAGES_FOR_CARDS,
  buildInsightCards,
  cardActions,
  cardFooter,
  cardsAfterQuietModeOff,
  dismissCard,
  isDismissed,
  reportsAvailable,
  visibleCards,
  type CardCandidate,
  type DismissState,
} from '../src/knowledge-graph/insights'

function candidate(overrides: Partial<CardCandidate> = {}): CardCandidate {
  return {
    type: 'bridge-page',
    pageId: 'p1',
    number: 12,
    reportRoute: '/graph/bridges',
    computedAt: 1000,
    stale: false,
    ...overrides,
  }
}

const readAll = (): boolean => true

describe('card types', () => {
  it('has exactly the five listed types', () => {
    expect([...INSIGHT_CARD_TYPES]).toEqual([
      'bridge-page',
      'cluster-growth',
      'pair-to-connect',
      'page-with-no-links',
      'broken-link',
    ])
  })

  it('shows nothing for a workspace under ten pages', () => {
    const cards = buildInsightCards({
      workspaceId: 'ws',
      pageCount: MIN_PAGES_FOR_CARDS - 1,
      candidates: [candidate()],
      canRead: readAll,
    })
    expect(cards).toEqual([])
  })

  it('states the number behind the card', () => {
    const [card] = buildInsightCards({
      workspaceId: 'ws',
      pageCount: 12,
      candidates: [candidate({ number: 12 })],
      canRead: readAll,
    })
    expect(card!.number).toBe(12)
    expect(card!.params.number).toBe(12)
    expect(card!.numberKey).toBe('insight.bridge-page.number')
  })

  it('never shows a card for a page the viewer cannot read', () => {
    const cards = buildInsightCards({
      workspaceId: 'ws',
      pageCount: 12,
      candidates: [candidate({ pageId: 'secret' })],
      canRead: () => false,
    })
    expect(cards).toEqual([])
  })

  it('hides a card whose report failed', () => {
    const cards = buildInsightCards({
      workspaceId: 'ws',
      pageCount: 12,
      candidates: [candidate()],
      failedReports: new Set(['/graph/bridges']),
      canRead: readAll,
    })
    expect(cards).toEqual([])
  })

  it('orders by report then page', () => {
    const cards = buildInsightCards({
      workspaceId: 'ws',
      pageCount: 12,
      candidates: [
        candidate({ type: 'broken-link', pageId: 'b', reportRoute: '/repair' }),
        candidate({ type: 'bridge-page', pageId: 'b', reportRoute: '/graph/bridges' }),
        candidate({ type: 'bridge-page', pageId: 'a', reportRoute: '/graph/bridges' }),
      ],
      canRead: readAll,
    })
    expect(cards.map((card) => `${card.reportRoute}:${card.pageId}`)).toEqual([
      '/graph/bridges:a',
      '/graph/bridges:b',
      '/repair:b',
    ])
  })

  it('places a page card in the panel and a workspace card in the sidebar', () => {
    const cards = buildInsightCards({
      workspaceId: 'ws',
      pageCount: 12,
      candidates: [
        candidate({ pageId: 'p1' }),
        candidate({ type: 'cluster-growth', pageId: null }),
      ],
      canRead: readAll,
    })
    expect(cards.find((card) => card.type === 'bridge-page')!.surface).toBe('page-panel')
    expect(cards.find((card) => card.type === 'cluster-growth')!.surface).toBe('graph-sidebar')
  })

  it('links every card to its report', () => {
    for (const card of buildInsightCards({
      workspaceId: 'ws',
      pageCount: 12,
      candidates: INSIGHT_CARD_TYPES.map((type) =>
        candidate({ type, reportRoute: `/report/${type}` }),
      ),
      canRead: readAll,
    })) {
      expect(card.reportRoute).toBe(`/report/${card.type}`)
    }
  })
})

describe('dismissal and quiet mode', () => {
  const at = 1_000_000
  const day = 24 * 60 * 60 * 1000
  const dismissal = {
    workspaceId: 'ws',
    pageId: 'p1',
    type: 'bridge-page' as const,
    dismissedAt: at,
  }

  it('keeps a dismissed card type quiet for 30 days', () => {
    const state: DismissState = { dismissals: [dismissal], quietMode: false }
    expect(isDismissed(state, dismissal, at + DISMISS_QUIET_DAYS * day)).toBe(true)
    expect(isDismissed(state, dismissal, at + DISMISS_QUIET_DAYS * day + 1)).toBe(false)
  })

  it('keeps the quiet window per page and per type', () => {
    const state: DismissState = { dismissals: [dismissal], quietMode: false }
    expect(isDismissed(state, { ...dismissal, pageId: 'p2' }, at)).toBe(false)
    expect(isDismissed(state, { ...dismissal, type: 'broken-link' }, at)).toBe(false)
  })

  it('replaces a repeat dismissal instead of stacking it', () => {
    const state = dismissCard(
      { dismissals: [dismissal], quietMode: false },
      { ...dismissal, dismissedAt: at + 10 },
    )
    expect(state.dismissals).toHaveLength(1)
    expect(state.dismissals[0]!.dismissedAt).toBe(at + 10)
  })

  it('hides every card in quiet mode and keeps the reports', () => {
    const cards = buildInsightCards({
      workspaceId: 'ws',
      pageCount: 12,
      candidates: [candidate()],
      canRead: readAll,
    })
    expect(visibleCards(cards, { dismissals: [], quietMode: true }, at)).toEqual([])
    expect(reportsAvailable().key).toBe('insight.reports-available')
    expect(cardsAfterQuietModeOff().key).toBe('insight.next-recompute')
  })

  it('filters dismissed cards but keeps the rest', () => {
    const cards = buildInsightCards({
      workspaceId: 'ws',
      pageCount: 12,
      candidates: [candidate(), candidate({ type: 'broken-link', reportRoute: '/repair' })],
      canRead: readAll,
    })
    const visible = visibleCards(cards, { dismissals: [dismissal], quietMode: false }, at)
    expect(visible.map((card) => card.type)).toEqual(['broken-link'])
  })
})

describe('card chrome', () => {
  const card = buildInsightCards({
    workspaceId: 'ws',
    pageCount: 12,
    candidates: [candidate({ stale: true })],
    canRead: readAll,
  })[0]!

  it('offers one action and one dismiss', () => {
    expect(cardActions(card)).toEqual({
      action: 'insight.action.open-report',
      dismiss: 'insight.action.dismiss',
    })
  })

  it('shows the timestamp in the footer when stale', () => {
    expect(cardFooter(card)).toEqual({
      key: 'insight.stale-footer',
      params: { computedAt: 1000 },
    })
  })

  it('has no footer when the card is current', () => {
    const current = buildInsightCards({
      workspaceId: 'ws',
      pageCount: 12,
      candidates: [candidate({ stale: false })],
      canRead: readAll,
    })[0]!
    expect(cardFooter(current)).toBeNull()
  })
})
