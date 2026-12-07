'use client'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  MIN_PAGES_FOR_CARDS,
  cardActions,
  cardFooter,
  dismissCard,
  visibleCards,
  type DismissState,
  type InsightCard,
} from '@learning-hub/core/knowledge-graph/insights'
import { ReadOutcome } from '@/components/ReadOutcome'
import { useReadResult } from '@/lib/read-state'
import { apiDownload, apiGet } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'graph.insights.title': 'Graph insights',
  'graph.insights.min-pages': 'Insight cards start at {min} pages.',
  'graph.insights.quiet': 'Quiet mode',
  'graph.insights.quiet-on': 'Cards are off while quiet mode is on.',
  'graph.insights.empty': 'No insight cards for this graph right now.',
  'graph.insights.load-failed': 'The insight cards could not be read.',
  'graph.insights.export-csv': 'Export CSV',
  'graph.insights.export-markdown': 'Export Markdown',
  'graph.insights.export-failed': 'The export could not be written.',
  'graph.insights.dismissed': 'Hidden for now',
  'insight.bridge-page': '{title} bridges parts of the graph.',
  'insight.bridge-page.number': '{in} links in, {out} links out',
  'insight.cluster-growth': 'A cluster grew.',
  'insight.cluster-growth.number': '{number} pages',
  'insight.pair-to-connect': 'Two pages share neighbours without linking.',
  'insight.pair-to-connect.number': '{number} shared neighbours',
  'insight.page-with-no-links': '{title} has no links either way.',
  'insight.page-with-no-links.number': '{number} links',
  'insight.broken-link': '{title} has links to pages that do not exist.',
  'insight.broken-link.number': '{number} broken links',
  'insight.action.open-report': 'Open report',
  'insight.action.open-pair': 'Open the pair',
  'insight.action.open-repair': 'Repair links',
  'insight.action.dismiss': 'Dismiss',
  'insight.stale-footer': 'Computed {computedAt}',
  'insight.reports-available': 'Reports stay available in quiet mode.',
  'insight.next-recompute': 'Cards come back on the next recompute.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

/**
 * Graph insight cards (spec 05 KNW-208, KNW-209) with the export actions (KNW-210). Cards come
 * from the graph route; the panel only decides which ones show, after quiet mode and dismissals,
 * and offers one action and one dismiss per card as the core says. Never a modal.
 *
 * Each action goes to the surface that already owns the thing the card is about, rather than to a
 * second copy of it here: a report opens in the graph metrics panel (`onAction`), a pair opens in the
 * common context panel (`onAction`), and "Repair links" is a link to the link index in developer
 * settings, which is where the repair buttons are. The action used to be a button with no handler,
 * so every card offered a click that did nothing.
 */
export function GraphInsightsPanelView({
  cards,
  pageCount,
  quietMode = false,
  onDismiss,
  onToggleQuiet,
  onExport,
  onAction,
  repairHref = '/settings/developer',
  t = t0,
}: {
  cards: readonly InsightCard[]
  pageCount: number
  quietMode?: boolean
  onDismiss?: (card: InsightCard) => void
  onToggleQuiet?: () => void
  onExport?: (format: 'csv' | 'markdown') => void
  /** Opens the report or the pair the card names, on the panel that already renders it. */
  onAction?: (card: InsightCard) => void
  /** Where "Repair links" goes: the link index section of developer settings. */
  repairHref?: string
  t?: Translate
}) {
  const small = pageCount < MIN_PAGES_FOR_CARDS
  return (
    <section
      data-testid="graph-insights-panel"
      aria-label={t('graph.insights.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
          {t('graph.insights.title')}
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleQuiet}
            aria-pressed={quietMode}
            className="min-h-9 rounded-lg border border-neutral-200/80 px-2 text-xs text-neutral-700 dark:border-neutral-700/70 dark:text-neutral-200"
          >
            {t('graph.insights.quiet')}
          </button>
          <button
            type="button"
            onClick={() => onExport?.('csv')}
            className="min-h-9 rounded-lg border border-neutral-200/80 px-2 text-xs text-neutral-700 dark:border-neutral-700/70 dark:text-neutral-200"
          >
            {t('graph.insights.export-csv')}
          </button>
          <button
            type="button"
            onClick={() => onExport?.('markdown')}
            className="min-h-9 rounded-lg border border-neutral-200/80 px-2 text-xs text-neutral-700 dark:border-neutral-700/70 dark:text-neutral-200"
          >
            {t('graph.insights.export-markdown')}
          </button>
        </div>
      </div>
      {small ? (
        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
          {t('graph.insights.min-pages', { min: MIN_PAGES_FOR_CARDS })}
        </p>
      ) : quietMode ? (
        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
          {t('graph.insights.quiet-on')}
        </p>
      ) : cards.length === 0 ? (
        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
          {t('graph.insights.empty')}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {cards.map((card) => {
            const footer = cardFooter(card)
            const actions = cardActions(card)
            return (
              <li
                key={`${card.type}-${card.pageId ?? 'workspace'}`}
                className="rounded-xl bg-neutral-900/[0.03] px-3 py-2 dark:bg-white/5"
              >
                <p className="text-sm text-neutral-800 dark:text-neutral-200">
                  {t(card.textKey, card.params)}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                  {t(card.numberKey, { ...card.params, number: card.number })}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {card.actionKey === 'insight.action.open-repair' ? (
                    // Repairing links is the link index, which lives in developer settings: a plain
                    // link, because that is another page and not a panel on this one.
                    <a
                      href={repairHref}
                      className="inline-flex min-h-9 items-center rounded-lg border border-neutral-200/80 px-2 text-xs text-neutral-700 dark:border-neutral-700/70 dark:text-neutral-200"
                    >
                      {t(actions.action)}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAction?.(card)}
                      className="min-h-9 rounded-lg border border-neutral-200/80 px-2 text-xs text-neutral-700 dark:border-neutral-700/70 dark:text-neutral-200"
                    >
                      {t(actions.action)}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDismiss?.(card)}
                    className="min-h-9 rounded-lg px-2 text-xs text-neutral-500 dark:text-neutral-400"
                  >
                    {t(actions.dismiss)}
                  </button>
                  {footer ? (
                    <span className="text-xs text-neutral-400 dark:text-neutral-500">
                      {t(footer.key, footer.params)}
                    </span>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

const STORAGE_KEY = 'lh.graph.insights'

/** The panel as the app mounts it: cards from the route, dismissals kept on this device. */
export function GraphInsightsPanel({
  workspaceId = '',
  onAction,
  t,
}: {
  workspaceId?: string
  /** Opens the report or the pair the card names, on the panel that already renders it. */
  onAction?: (card: InsightCard) => void
  t?: Translate
}) {
  const translate = t ?? t0
  const [state, setState] = useState<DismissState>({ dismissals: [], quietMode: false })
  const [exportFailed, setExportFailed] = useState(false)
  const read = useReadResult(
    () =>
      apiGet<{ cards: InsightCard[]; pages: number }>('/api/pages/graph/insights', { workspaceId }),
    workspaceId,
    { enabled: Boolean(workspaceId) },
  )

  useEffect(() => {
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
      if (raw) setState(JSON.parse(raw) as DismissState)
    } catch {
      // A stored dismiss state that cannot be read starts empty rather than failing the page.
    }
  }, [])

  const save = useCallback((next: DismissState) => {
    setState(next)
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Storage can be blocked; the choice still holds for this session.
    }
  }, [])

  const dismiss = useCallback(
    (card: InsightCard) => {
      save(
        dismissCard(state, {
          workspaceId: card.workspaceId,
          pageId: card.pageId,
          type: card.type,
          dismissedAt: Date.now(),
        }),
      )
    },
    [save, state],
  )

  // `state` is the recompute trigger: `now` is the clock at the render that saw a dismissal change,
  // so the cards' relative times are measured from that moment. Reading it in the body is what makes
  // the dependency list true rather than an allowance.
  const now = useMemo(() => {
    void state
    return Date.now()
  }, [state])

  const exportGraph = useCallback(
    async (format: 'csv' | 'markdown') => {
      if (!workspaceId) return
      setExportFailed(false)
      try {
        await apiDownload(
          `/api/pages/graph/export?workspaceId=${encodeURIComponent(workspaceId)}&format=${format}`,
          `graph-export.${format === 'csv' ? 'csv' : 'md'}`,
        )
      } catch {
        setExportFailed(true)
      }
    },
    [workspaceId],
  )

  if (!workspaceId) return null
  return (
    <ReadOutcome state={read.state} what={translate('graph.insights.title')} onRetry={read.reload}>
      {(data) => (
        <>
          {exportFailed ? (
            <p role="alert" className="mt-4 text-xs text-rose-600 dark:text-rose-400">
              {translate('graph.insights.export-failed')}
            </p>
          ) : null}
          <GraphInsightsPanelView
            cards={visibleCards(data.cards, state, now)}
            pageCount={data.pages}
            quietMode={state.quietMode}
            onDismiss={dismiss}
            onToggleQuiet={() => save({ ...state, quietMode: !state.quietMode })}
            onExport={exportGraph}
            onAction={onAction}
            t={translate}
          />
        </>
      )}
    </ReadOutcome>
  )
}
