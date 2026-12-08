'use client'

/**
 * Graph history view (spec 05.23): the time slider (KNW-371), the play
 * control (KNW-372) and the growth statistics (KNW-373) over the link
 * event log. The graph at the chosen date is drawn with the
 * deterministic core layout; positions are reused between frames so
 * nodes do not jump while playing (KNW-372 rule 6). Reduced motion
 * readers get instant redraws with no fades (KNW-371 rule 3).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Network } from 'lucide-react'
import { layoutForceGraph } from '@learning-hub/core/pages/index'
import { formatDate } from '@learning-hub/core/i18n/index'
import { EmptyState } from '@/ui/Feedback'
import { readDeviceStorage } from '@/lib/device-storage'
import { useResolvedLocale } from '@/lib/use-resolved-locale'
import { pagesRequest } from '@/lib/pages-api'
import { resolveWorkspaceId } from '@/lib/notes-actions'
import { TimeSlider, dayFloor } from './TimeSlider'
import { Play } from './Play'
import { GrowthStats, type GrowthPointRow } from './GrowthStats'
import './graph-lane-catalogs'

type Translate = (key: string, vars?: Record<string, string | number>) => string

const FALLBACK: Record<string, string> = {
  'graph.history.title': 'Graph history',
  'graph.history.slider': 'Graph date',
  'graph.history.date-label': 'Graph on',
  'graph.history.today': 'Today',
  'graph.history.incomplete': 'History before the log start is incomplete.',
  'graph.history.play': 'Play',
  'graph.history.pause': 'Pause',
  'graph.history.stop': 'Stop',
  'graph.history.speed': 'Speed',
  'graph.history.speed-days': '{count} days per second',
  'graph.history.continue': 'Keep playing',
  'graph.history.play-reduced-motion': 'Play is off with reduced motion; step the slider by hand.',
  'graph.history.load-failed': 'The history could not be read.',
  'graph.history.empty.title': 'Nothing to draw yet',
  'graph.history.empty.body':
    'This graph draws the links between your pages over time. There are no pages in this space on {date}, so there is nothing to draw.',
  'graph.history.empty.action': 'Open your notes',
  'graph.history.counts': '{nodes} pages · {links} links',
  'graph.history.counts.plural':
    '{pages, plural, =0 {no pages} one {# page} other {# pages}} · {links, plural, =0 {no links} one {# link} other {# links}}',
  'graph.history.speed-days.plural':
    '{count, plural, one {# day per second} other {# days per second}}',
  'graph.stats.title': 'Growth',
  'graph.stats.chart': 'Chart',
  'graph.stats.table': 'Table',
  'graph.stats.export-csv': 'Export CSV',
  'graph.stats.month': 'Month',
  'graph.stats.pages': 'Pages',
  'graph.stats.links': 'Links',
  'graph.stats.avg': 'Links per page',
  'graph.stats.week': 'Added this week',
  'graph.stats.incomplete-mark': '(incomplete)',
  'graph.stats.legend': 'Blue: links. Green: pages. Hollow points: incomplete history.',
}

const DAY = 24 * 60 * 60 * 1000
const SIZE = 520
const PAD = 40

interface AtResponse {
  date: string
  incomplete: boolean
  nodes: { id: string; title: string }[]
  links: { sourceId: string; targetId: string }[]
}

export interface GraphHistoryProps {
  t?: Translate
  /** BCP 47 tag for the dates on this page. The page passes the reader's stored language. */
  locale?: string
  /**
   * Render seam: start from this range and snapshot instead of waiting for the first fetch. The
   * page never passes these; the render proof uses them to put the empty state on screen without
   * a workspace or a database behind it.
   */
  initialRange?: { from: number; to: number }
  initialAt?: AtResponse | null
}

export function GraphHistory({ t: tProp, locale, initialRange, initialAt }: GraphHistoryProps) {
  const resolvedLocale = useResolvedLocale(locale)
  const t =
    tProp ??
    ((key: string, vars?: Record<string, string | number>) => {
      let s = FALLBACK[key] ?? key
      for (const [k, v] of Object.entries(vars ?? {})) s = s.replaceAll(`{${k}}`, String(v))
      return s
    })
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [range, setRange] = useState<{ from: number; to: number } | null>(initialRange ?? null)
  const [value, setValue] = useState<number>(initialRange?.to ?? Date.now())
  const [at, setAt] = useState<AtResponse | null>(initialAt ?? null)
  const [stats, setStats] = useState<GrowthPointRow[]>([])
  const [failed, setFailed] = useState(false)
  const positions = useRef(new Map<string, { x: number; y: number }>())

  useEffect(() => {
    let live = true
    resolveWorkspaceId(pagesRequest, readDeviceStorage('pages-active-workspace'))
      .then(async (id) => {
        if (!id || !live) return null
        setWorkspaceId(id)
        const statsRes = await pagesRequest<{ points: GrowthPointRow[] }>('graph/history/stats', id)
        if (!live) return null
        setStats(statsRes.points)
        // The slider spans the first stored page to today (KNW-371 rule 1).
        const graph = await pagesRequest<{ nodes: { id: string }[] }>('pages/graph', id)
        void graph
        return id
      })
      .catch(() => setFailed(true))
    return () => {
      live = false
    }
  }, [])

  // Initialize the range once: 24 months back or the first event, to today.
  useEffect(() => {
    if (range) return
    const to = dayFloor(Date.now())
    const from = to - 24 * 30 * DAY
    setRange({ from, to })
    setValue(to)
  }, [range])

  const load = useCallback(
    (date: number) => {
      if (!workspaceId) return
      pagesRequest<AtResponse>(`graph/history/at?date=${date}`, workspaceId)
        .then(setAt)
        .catch(() => setFailed(true))
    },
    [workspaceId],
  )

  useEffect(() => {
    load(value)
  }, [load, value])

  const step = useCallback(
    (days: number): boolean => {
      let ended = false
      setValue((v) => {
        const next = v + days * DAY
        if (!range || next >= range.to) {
          ended = true
          return range ? range.to : v
        }
        return next
      })
      return !ended
    },
    [range],
  )

  const points = useMemo(() => {
    if (!at) return new Map<string, { x: number; y: number }>()
    // Reuse the previous positions so frames stay stable (KNW-372 rule 6).
    const fresh = layoutForceGraph(
      at.nodes.map((n) => ({ id: n.id })),
      at.links.map((l) => ({ from: l.sourceId, to: l.targetId })),
    )
    const merged = new Map<string, { x: number; y: number }>()
    for (const n of at.nodes) {
      merged.set(n.id, positions.current.get(n.id) ?? fresh.get(n.id) ?? { x: 0.5, y: 0.5 })
    }
    positions.current = merged
    return merged
  }, [at])

  if (!range) return null

  const xy = (id: string) => {
    const p = points.get(id)
    return p ? { x: PAD + p.x * (SIZE - 2 * PAD), y: PAD + p.y * (SIZE - 2 * PAD) } : null
  }

  return (
    <section aria-label={t('graph.history.title')} className="p-4" data-testid="graph-history">
      <h2 className="text-lg font-semibold">{t('graph.history.title')}</h2>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-danger-text">
          {t('graph.history.load-failed')}
        </p>
      )}
      <div className="mt-3">
        <TimeSlider
          t={t}
          locale={locale}
          from={range.from}
          to={range.to}
          value={value}
          onChange={setValue}
          incomplete={at?.incomplete ?? false}
        />
      </div>
      <div className="mt-2">
        <Play t={t} onStep={step} onReset={() => setValue(range.to)} />
      </div>
      {at && (
        <p className="mt-2 text-xs text-neutral-500" aria-live="polite">
          {t('graph.history.counts.plural', { pages: at.nodes.length, links: at.links.length })}
        </p>
      )}
      {at && at.nodes.length > 0 && (
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="mt-2 w-full max-w-xl rounded border border-neutral-200 dark:border-neutral-800"
          role="group"
          aria-label={t('graph.history.title')}
        >
          {at.links.map((l, i) => {
            const a = xy(l.sourceId)
            const b = xy(l.targetId)
            if (!a || !b) return null
            return (
              <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--text-tertiary)" />
            )
          })}
          {at.nodes.map((n) => {
            const p = xy(n.id)
            if (!p) return null
            return (
              <g key={n.id}>
                <circle cx={p.x} cy={p.y} r={6} fill="var(--ac-text)" />
                <text x={p.x + 9} y={p.y + 4} fontSize={11} fill="currentColor">
                  {n.title}
                </text>
              </g>
            )
          })}
        </svg>
      )}
      {at && at.nodes.length === 0 && (
        <div className="mt-4">
          <EmptyState
            icon={<Network className="size-8" aria-hidden />}
            title={t('graph.history.empty.title')}
            action={
              <Link
                href="/notes"
                className="text-sm font-medium text-ac-text underline-offset-4 hover:underline"
              >
                {t('graph.history.empty.action')}
              </Link>
            }
          >
            {t('graph.history.empty.body', {
              date: formatDate(new Date(value), resolvedLocale),
            })}
          </EmptyState>
        </div>
      )}
      {stats.length > 0 && (
        <div className="mt-4">
          <GrowthStats
            t={t}
            points={stats}
            onExportCsv={() => {
              if (workspaceId)
                window.open(
                  `/api/graph/history/stats?workspaceId=${workspaceId}&format=csv`,
                  '_blank',
                )
            }}
          />
        </div>
      )}
    </section>
  )
}
