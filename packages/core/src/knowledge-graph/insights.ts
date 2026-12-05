/**
 * Insight cards and their surfaces (spec KNW-208, detail KNW-1032 and KNW-1033).
 *
 * Five card types, each computed from a report that already exists and each
 * carrying the number behind it. A card shows in the graph sidebar or the page
 * information panel, never as a modal or a toast, is dismissed for 30 days per
 * page or workspace, and disappears entirely under quiet mode while the reports
 * stay available.
 */

/** The five card types. Nothing else is an insight card. */
export const INSIGHT_CARD_TYPES = [
  'bridge-page',
  'cluster-growth',
  'pair-to-connect',
  'page-with-no-links',
  'broken-link',
] as const

export type InsightCardType = (typeof INSIGHT_CARD_TYPES)[number]

/** A workspace smaller than this shows no cards at all. */
export const MIN_PAGES_FOR_CARDS = 10

/** A dismissed card type stays quiet this long. */
export const DISMISS_QUIET_DAYS = 30

export interface InsightCard {
  type: InsightCardType
  workspaceId: string
  /** The page the card is about, or null for a workspace wide card. */
  pageId: string | null
  /** Route of the report the card is computed from. */
  reportRoute: string
  /** i18n key for the card text. */
  textKey: string
  /** The number behind the card, so it is checkable. */
  number: number
  numberKey: string
  actionKey: string
  /** Where the card may appear. Never a modal or a toast. */
  surface: 'graph-sidebar' | 'page-panel'
  stale: boolean
  computedAt: number
  params: Record<string, string | number>
}

export interface CardCandidate {
  type: InsightCardType
  pageId: string | null
  number: number
  reportRoute: string
  computedAt: number
  stale: boolean
  params?: Record<string, string | number>
}

export interface BuildCardsInput {
  workspaceId: string
  /** Pages the workspace has, used for the small workspace rule. */
  pageCount: number
  candidates: readonly CardCandidate[]
  /** Reports that failed this pass; their cards are hidden. */
  failedReports?: ReadonlySet<string>
  /** Pages the viewer can read; a card never names a page outside this set. */
  canRead: (pageId: string) => boolean
}

/** Card text and action keys per type. */
const CARD_KEYS: Record<
  InsightCardType,
  { textKey: string; numberKey: string; actionKey: string }
> = {
  'bridge-page': {
    textKey: 'insight.bridge-page',
    numberKey: 'insight.bridge-page.number',
    actionKey: 'insight.action.open-report',
  },
  'cluster-growth': {
    textKey: 'insight.cluster-growth',
    numberKey: 'insight.cluster-growth.number',
    actionKey: 'insight.action.open-report',
  },
  'pair-to-connect': {
    textKey: 'insight.pair-to-connect',
    numberKey: 'insight.pair-to-connect.number',
    actionKey: 'insight.action.open-pair',
  },
  'page-with-no-links': {
    textKey: 'insight.page-with-no-links',
    numberKey: 'insight.page-with-no-links.number',
    actionKey: 'insight.action.open-report',
  },
  'broken-link': {
    textKey: 'insight.broken-link',
    numberKey: 'insight.broken-link.number',
    actionKey: 'insight.action.open-repair',
  },
}

/**
 * Build the cards one pass shows: five types only, hidden when the workspace is
 * under ten pages, hidden when the report failed, hidden when the viewer cannot
 * read the page, and ordered by report then page.
 */
export function buildInsightCards(input: BuildCardsInput): InsightCard[] {
  if (input.pageCount < MIN_PAGES_FOR_CARDS) return []
  const cards: InsightCard[] = []
  for (const candidate of input.candidates) {
    if (input.failedReports?.has(candidate.reportRoute)) continue
    if (candidate.pageId && !input.canRead(candidate.pageId)) continue
    const keys = CARD_KEYS[candidate.type]
    cards.push({
      type: candidate.type,
      workspaceId: input.workspaceId,
      pageId: candidate.pageId,
      reportRoute: candidate.reportRoute,
      textKey: keys.textKey,
      number: candidate.number,
      numberKey: keys.numberKey,
      actionKey: keys.actionKey,
      surface: candidate.pageId ? 'page-panel' : 'graph-sidebar',
      stale: candidate.stale,
      computedAt: candidate.computedAt,
      params: { number: candidate.number, ...(candidate.params ?? {}) },
    })
  }
  return cards.sort(
    (a, b) =>
      a.reportRoute.localeCompare(b.reportRoute) || (a.pageId ?? '').localeCompare(b.pageId ?? ''),
  )
}

export interface Dismissal {
  workspaceId: string
  /** Page the card was about, or null for a workspace wide card. */
  pageId: string | null
  type: InsightCardType
  dismissedAt: number
}

export interface DismissState {
  dismissals: readonly Dismissal[]
  quietMode: boolean
}

/** True while a dismissal keeps that card type quiet for its page or workspace. */
export function isDismissed(
  state: DismissState,
  target: { workspaceId: string; pageId: string | null; type: InsightCardType },
  now: number,
): boolean {
  const window = DISMISS_QUIET_DAYS * 24 * 60 * 60 * 1000
  return state.dismissals.some(
    (dismissal) =>
      dismissal.workspaceId === target.workspaceId &&
      dismissal.pageId === target.pageId &&
      dismissal.type === target.type &&
      now - dismissal.dismissedAt <= window,
  )
}

export function dismissCard(state: DismissState, dismissal: Dismissal): DismissState {
  const rest = state.dismissals.filter(
    (existing) =>
      !(
        existing.workspaceId === dismissal.workspaceId &&
        existing.pageId === dismissal.pageId &&
        existing.type === dismissal.type
      ),
  )
  return { ...state, dismissals: [...rest, dismissal] }
}

/** Cards one pass shows: quiet mode and dismissals both filter, reports do not. */
export function visibleCards(
  cards: readonly InsightCard[],
  state: DismissState,
  now: number,
): InsightCard[] {
  if (state.quietMode) return []
  return cards.filter(
    (card) =>
      !isDismissed(
        state,
        { workspaceId: card.workspaceId, pageId: card.pageId, type: card.type },
        now,
      ),
  )
}

/** Quiet mode turns every card off in one setting and keeps the reports. */
export function reportsAvailable(): { key: string } {
  return { key: 'insight.reports-available' }
}

/** Turning quiet mode off shows cards on the next recompute, not at once. */
export function cardsAfterQuietModeOff(): { key: string } {
  return { key: 'insight.next-recompute' }
}

/** A card footer shows the timestamp when the card is stale. */
export function cardFooter(
  card: InsightCard,
): { key: string; params: { computedAt: number } } | null {
  return card.stale
    ? { key: 'insight.stale-footer', params: { computedAt: card.computedAt } }
    : null
}

/** Every card offers exactly one action and one dismiss. */
export function cardActions(card: InsightCard): { action: string; dismiss: string } {
  return { action: card.actionKey, dismiss: 'insight.action.dismiss' }
}
