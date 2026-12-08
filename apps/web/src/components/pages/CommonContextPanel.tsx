'use client'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'
import { formatMessage } from '@learning-hub/core/i18n/plural'

const FALLBACK: Record<string, string> = {
  'graph.common.title': 'What two pages share',
  'graph.common.from': 'From',
  'graph.common.to': 'To',
  'graph.common.find': 'Look at the pair',
  'graph.common.pick': 'Pick two pages to see what they share.',
  'graph.common.neighbours.title': 'Pages that link to both',
  'graph.common.neighbours.count': '{count} pages link to both',
  'graph.common.neighbours.empty': '{from} and {to} share no page that links to both.',
  'graph.common.neighbours.strong': 'Same link type on both sides',
  'graph.common.neighbours.side': '{type} from {side}',
  'graph.common.neighbours.plain': 'No type set',
  'graph.common.tags.title': 'Tags they both carry',
  'graph.common.tags.count': '{count} shared tags',
  'graph.common.tags.empty': 'No shared tags.',
  'graph.common.bridges.title': 'Pages that would bridge them',
  'graph.common.bridges.empty': 'No page would bridge them right now.',
  'graph.common.bridges.row':
    '{title} links to {side} and already reaches {shared, plural, one {# page} other {# pages}} of the other side.',
  'graph.common.bridges.accept': 'Add the missing link',
  'graph.common.bridges.accepted': 'Added the link from {title}.',
  'graph.common.bridges.failed': 'The link could not be added.',
  'graph.common.failed': 'The pair could not be read.',
  'graph.common.origin': 'Suggested bridge',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  // The fallback copy carries the same plural blocks as the catalog, so it renders through the
  // same formatter: a naive placeholder replace would print the block instead of choosing a form.
  return params ? formatMessage(text, params, 'en') : text
}

export interface CommonNeighbourRow {
  id: string
  title: string
  fromType: string | null
  toType: string | null
  strongBridge: boolean
}

export interface BridgeRow {
  id: string
  title: string
  linksTo: 'from' | 'to'
  sharedNeighbours: number
  clusterSize: number
}

export interface PairView {
  from: { id: string; title: string }
  to: { id: string; title: string }
  neighbours: { rows: CommonNeighbourRow[]; total: number }
  tags: { rows: { key: string; label: string }[]; total: number }
  bridges: BridgeRow[]
}

export interface CommonContextViewProps {
  pages?: { id: string; title: string }[]
  from?: string
  to?: string
  view?: PairView | null
  accepted?: string | null
  error?: string | null
  onFromChange?: (id: string) => void
  onToChange?: (id: string) => void
  onFind?: () => void
  onAccept?: (bridge: BridgeRow) => void
  t?: Translate
}

/**
 * The pair panel (spec 05 KNW-203): the pages that link to both with their types, the tags both
 * pages carry, and up to three pages that would bridge them. A pair that shares nothing says so in
 * words naming both pages. A bridge stays a suggestion until its accept button writes the link.
 */
export function CommonContextView({
  pages = [],
  from = '',
  to = '',
  view = null,
  accepted = null,
  error = null,
  onFromChange,
  onToChange,
  onFind,
  onAccept,
  t = t0,
}: CommonContextViewProps) {
  const names = view ? { from: view.from.title, to: view.to.title } : { from: '', to: '' }
  const side = (which: 'from' | 'to') => (which === 'from' ? names.from : names.to)
  return (
    <section className="mt-6 space-y-3" data-testid="common-context">
      <h2 className="font-medium">{t('graph.common.title')}</h2>
      {error ? (
        <p
          dir="auto"
          role="alert"
          className="text-sm text-danger-text"
          data-testid="common-context-error"
        >
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <label className="block text-sm">
          <span>{t('graph.common.from')}</span>
          <select
            className="mt-1 min-h-11 rounded border px-3"
            value={from}
            onChange={(event) => onFromChange?.(event.target.value)}
          >
            <option value="">{t('graph.common.pick')}</option>
            {pages.map((page) => (
              <option key={page.id} value={page.id}>
                {page.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span>{t('graph.common.to')}</span>
          <select
            className="mt-1 min-h-11 rounded border px-3"
            value={to}
            onChange={(event) => onToChange?.(event.target.value)}
          >
            <option value="">{t('graph.common.pick')}</option>
            {pages.map((page) => (
              <option key={page.id} value={page.id}>
                {page.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        type="button"
        disabled={from === '' || to === ''}
        className="min-h-11 rounded border px-3 text-sm"
        onClick={() => onFind?.()}
      >
        {t('graph.common.find')}
      </button>
      {view === null ? null : (
        <div className="space-y-4">
          <div data-testid="common-context-neighbours">
            <h3 className="text-sm font-medium">{t('graph.common.neighbours.title')}</h3>
            {view.neighbours.total === 0 ? (
              <p role="status" className="text-sm">
                {t('graph.common.neighbours.empty', { from: names.from, to: names.to })}
              </p>
            ) : (
              <>
                <p role="status" className="text-xs opacity-70">
                  {t('graph.common.neighbours.count', { count: view.neighbours.total })}
                </p>
                <ul className="space-y-1 text-sm">
                  {view.neighbours.rows.map((row) => (
                    <li key={row.id} data-testid="common-context-neighbour">
                      <span>{row.title}</span>
                      <span className="block text-xs opacity-70">
                        {t('graph.common.neighbours.side', {
                          type: row.fromType ?? t('graph.common.neighbours.plain'),
                          side: names.from,
                        })}
                        {' / '}
                        {t('graph.common.neighbours.side', {
                          type: row.toType ?? t('graph.common.neighbours.plain'),
                          side: names.to,
                        })}
                      </span>
                      {row.strongBridge ? (
                        <span className="block text-xs">{t('graph.common.neighbours.strong')}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div data-testid="common-context-tags">
            <h3 className="text-sm font-medium">{t('graph.common.tags.title')}</h3>
            {view.tags.total === 0 ? (
              <p role="status" className="text-sm">
                {t('graph.common.tags.empty')}
              </p>
            ) : (
              <>
                <p className="text-xs opacity-70">
                  {t('graph.common.tags.count', { count: view.tags.total })}
                </p>
                <ul className="flex flex-wrap gap-2 text-sm">
                  {view.tags.rows.map((tag) => (
                    <li key={tag.key} className="rounded border px-2 py-1" dir="auto">
                      {tag.label}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div data-testid="common-context-bridges">
            <h3 className="text-sm font-medium">{t('graph.common.bridges.title')}</h3>
            {accepted ? (
              <p role="status" className="text-sm" data-testid="common-context-accepted">
                {t('graph.common.bridges.accepted', { title: accepted })}
              </p>
            ) : null}
            {view.bridges.length === 0 ? (
              <p role="status" className="text-sm">
                {t('graph.common.bridges.empty')}
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {view.bridges.map((row) => (
                  <li key={row.id} data-testid="common-context-bridge">
                    <span>
                      {t('graph.common.bridges.row', {
                        title: row.title,
                        side: side(row.linksTo),
                        shared: row.sharedNeighbours,
                      })}
                    </span>
                    <button
                      type="button"
                      className="ms-2 min-h-11 rounded border px-2"
                      onClick={() => onAccept?.(row)}
                    >
                      {t('graph.common.bridges.accept')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

/** The panel as the app mounts it: load the pages, then read the pair and accept a bridge. */
export function CommonContextPanel({
  workspaceId = '',
  from = '',
  to = '',
  pair = null,
  t,
}: {
  workspaceId?: string
  from?: string
  to?: string
  /**
   * A pair another panel asked for, for example a graph insight card's action: both pages are
   * selected and the pair is read. Each request is a new object, so the same pair can be asked twice.
   */
  pair?: { from: string; to: string; at: number } | null
  t?: Translate
}) {
  const translate = t ?? t0
  const [pages, setPages] = useState<{ id: string; title: string }[]>([])
  const [start, setStart] = useState(from)
  const [end, setEnd] = useState(to)
  const [view, setView] = useState<PairView | null>(null)
  const [accepted, setAccepted] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!workspaceId) return
    try {
      const body = await apiGet<{ pages: { id: string; title: string }[] }>(
        `/api/pages?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setPages(body.pages.map((page) => ({ id: page.id, title: page.title })))
    } catch {
      setError(translate('graph.common.failed'))
    }
  }, [workspaceId, translate])

  useEffect(() => {
    void load()
  }, [load])

  const findPair = async (fromId: string, toId: string) => {
    setStart(fromId)
    setEnd(toId)
    setError(null)
    setAccepted(null)
    try {
      setView(
        await apiGet<PairView>(
          `/api/pages/graph/common?workspaceId=${encodeURIComponent(
            workspaceId,
          )}&from=${encodeURIComponent(fromId)}&to=${encodeURIComponent(toId)}`,
        ),
      )
    } catch {
      setError(translate('graph.common.failed'))
    }
  }

  const find = () => findPair(start, end)

  // A pair asked for from another panel: fill both sides and read it. Without the scroll the action
  // would look like it did nothing, because this panel sits below the one that asked.
  // `findPair` is rebuilt every render (the translator comes in as an inline function), so the effect
  // reaches it through a ref instead of listing it: a request is a new `pair` object, which is the
  // only thing that should open a pair, and a function dependency would re-run this on every render.
  const findPairRef = useRef(findPair)
  findPairRef.current = findPair
  useEffect(() => {
    if (!pair || pair.from === '' || pair.to === '') return
    void findPairRef.current(pair.from, pair.to)
  }, [pair])

  useEffect(() => {
    if (!view) return
    document.querySelector('[data-testid="common-context"]')?.scrollIntoView({ block: 'start' })
  }, [view])

  const accept = async (bridge: BridgeRow) => {
    setError(null)
    try {
      await apiSend(
        `/api/pages/graph/common?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        {
          from: start,
          to: end,
          bridge: bridge.id,
          context: translate('graph.common.origin'),
        },
      )
      await find()
      setAccepted(bridge.title)
    } catch {
      setError(translate('graph.common.bridges.failed'))
    }
  }

  return (
    <CommonContextView
      pages={pages}
      from={start}
      to={end}
      view={view}
      accepted={accepted}
      error={error}
      onFromChange={setStart}
      onToChange={setEnd}
      onFind={() => void find()}
      onAccept={(bridge) => void accept(bridge)}
      t={t}
    />
  )
}
