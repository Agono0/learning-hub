'use client'
import { formatAppPercent } from '@/lib/format'
import React, { useCallback, useEffect, useState } from 'react'
import { Button } from '@/ui'
import { apiGet } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'
import { formatMessage } from '@learning-hub/core/i18n/plural'

const FALLBACK: Record<string, string> = {
  'metrics.title': 'Graph metrics',
  'metrics.pages': '{count} pages, {linked} with links',
  'metrics.connections':
    '{connections, plural, one {# connection} other {# connections}} over {links, plural, one {# link} other {# links}}',
  'metrics.density': 'Density {density}',
  'metrics.clustering': 'Clustering {value}',
  'metrics.components': '{count} separate groups',
  'metrics.topics': 'Topics',
  'metrics.topic-row': '{name}: {count} pages',
  'metrics.pairs': '{count} pairs',
  'metrics.singletons': '{count} pages on their own',
  'metrics.bridges': 'Pages that hold the graph together',
  'metrics.bridges-definition':
    'A bridge page is one whose removal splits the graph into more separate groups.',
  'metrics.bridges-too-small':
    'Bridge pages need at least {min, plural, one {# page} other {# pages}} in the graph.',
  'metrics.bottlenecks': 'Pages most paths run through',
  'metrics.bottlenecks-definition':
    'Ranked by the share of shortest paths between other pages that run through the page.',
  'metrics.bridge-row': 'removal adds {count} groups',
  'metrics.bottleneck-row': 'rank {rank}, {share} of the shortest paths',
  'metrics.open-page': 'Open',
  'metrics.orphans': 'Pages with no links',
  'metrics.broken': 'Pages with broken links',
  'metrics.cross': 'Pairs worth linking across topics',
  'metrics.none': 'Nothing here yet.',
  'metrics.retry': 'Try again',
  'metrics.failed': 'The graph metrics could not be read.',
  'report.bridges': 'Bridge pages',
  'report.orphans': 'Pages with no links',
  'report.pairs': 'Pairs to link',
  'report.broken-links': 'Broken links',
  'report.empty': 'Nothing in this report.',
  'report.capped': 'Showing the first {shown} of {total}.',
  'report.too-small': 'This report needs at least {min, plural, one {# page} other {# pages}}.',
  'report.close': 'Close the report',
  'report.failed': 'The report could not be read.',
  'report.pair': '{a} and {b} share {count} neighbours',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  // The fallback copy carries the same plural blocks as the catalog, so it renders through the
  // same formatter: a naive placeholder replace would print the block instead of choosing a form.
  return params ? formatMessage(text, params, 'en') : text
}

export interface GraphMetricsPayload {
  metrics: {
    nodes: number
    linkedNodes: number
    connections: number
    links: number
    density: number | null
    averageClustering: number | null
    components: number
  }
  densityText: string | null
  clusters: {
    topics: { id: string; name: string | null; pages: number }[]
    pairs: number
    singletons: number
  }
  bridges: { id: string; componentsAdded: number }[] | { tooSmall: true }
  minPagesForBridges: number
  bottlenecks: { id: string; share: number; rank: number; title: string }[]
  orphans: { id: string; title: string }[]
  brokenLinks: { id: string; title: string; count: number }[]
  crossPairs: { a: string; b: string; shared: number }[]
}

const pct = (v: number) => `${formatAppPercent(v)}`

export type GraphReportKind = 'bridges' | 'orphans' | 'pairs' | 'broken-links'

/** One literal path per report so the route scan can match each against a registered route. */
const REPORT_PATH: Record<GraphReportKind, string> = {
  bridges: '/api/pages/graph/bridges',
  orphans: '/api/pages/graph/orphans',
  pairs: '/api/pages/graph/pairs',
  'broken-links': '/api/pages/graph/broken-links',
}

export interface GraphReport {
  kind: GraphReportKind
  rows: { id: string; title: string; otherId?: string; otherTitle?: string; count: number }[]
  total: number
  capped: boolean
  tooSmall?: true
  minPages?: number
}

/** One report as it renders: the rows, what was left out, and the too-small case. */
export function GraphReportView({
  report,
  onClose,
  t = t0,
}: {
  report: GraphReport
  onClose?: () => void
  t?: Translate
}) {
  return (
    <div
      data-testid="graph-report"
      className="mt-3 rounded-xl border border-neutral-300/60 p-3 dark:border-neutral-600/60"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium">{t(`report.${report.kind}`)}</h3>
        <button type="button" className="min-h-9 text-xs underline" onClick={onClose}>
          {t('report.close')}
        </button>
      </div>
      {report.tooSmall ? (
        <p className="mt-1 text-xs opacity-60">
          {t('report.too-small', { min: report.minPages ?? 0 })}
        </p>
      ) : report.rows.length === 0 ? (
        <p className="mt-1 text-xs opacity-60">{t('report.empty')}</p>
      ) : (
        <ul className="mt-1 space-y-1 text-xs">
          {report.rows.map((row) =>
            row.otherTitle === undefined ? (
              <li
                key={row.id}
              >{`${row.title || row.id}${row.count > 0 ? `: ${row.count}` : ''}`}</li>
            ) : (
              <li key={`${row.id}-${row.otherId}`}>
                {t('report.pair', {
                  a: row.title || row.id,
                  b: row.otherTitle || row.otherId || '',
                  count: row.count,
                })}
              </li>
            ),
          )}
        </ul>
      )}
      {report.capped && (
        <p className="mt-1 text-xs opacity-60">
          {t('report.capped', { shown: report.rows.length, total: report.total })}
        </p>
      )}
    </div>
  )
}

/** The metrics as they render, from one payload. */
export function GraphMetricsView({
  data,
  report = null,
  onOpenReport,
  onCloseReport,
  onOpenPage,
  t = t0,
}: {
  data: GraphMetricsPayload
  report?: GraphReport | null
  onOpenReport?: (kind: GraphReportKind) => void
  onCloseReport?: () => void
  onOpenPage?: (pageId: string) => void
  t?: Translate
}) {
  const { metrics } = data
  return (
    <section
      data-testid="graph-metrics-panel"
      aria-label={t('metrics.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('metrics.title')}
      </h2>
      <p className="mt-2 text-xs opacity-70">
        {t('metrics.pages', { count: metrics.nodes, linked: metrics.linkedNodes })}
      </p>
      <p className="text-xs opacity-70">
        {t('metrics.connections', { connections: metrics.connections, links: metrics.links })}
      </p>
      <p className="text-xs opacity-70">
        {data.densityText === null ? '' : t('metrics.density', { density: data.densityText })}
        {metrics.averageClustering === null
          ? ''
          : ` ${t('metrics.clustering', { value: pct(metrics.averageClustering) })}`}
      </p>
      <p className="text-xs opacity-70">{t('metrics.components', { count: metrics.components })}</p>

      <h3 className="mt-4 text-xs font-medium">{t('metrics.topics')}</h3>
      {data.clusters.topics.length === 0 ? (
        <p className="mt-1 text-xs opacity-60">{t('metrics.none')}</p>
      ) : (
        <ul className="mt-1 space-y-1 text-xs">
          {data.clusters.topics.map((topic) => (
            <li key={topic.id}>
              {t('metrics.topic-row', { name: topic.name ?? topic.id, count: topic.pages })}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-1 text-xs opacity-70">
        {t('metrics.pairs', { count: data.clusters.pairs })}{' '}
        {t('metrics.singletons', { count: data.clusters.singletons })}
      </p>

      <h3 className="mt-4 text-xs font-medium">{t('metrics.bridges')}</h3>
      <p className="mt-1 text-xs opacity-60">{t('metrics.bridges-definition')}</p>
      {'tooSmall' in data.bridges ? (
        <p className="mt-1 text-xs opacity-60">
          {t('metrics.bridges-too-small', { min: data.minPagesForBridges })}
        </p>
      ) : data.bridges.length === 0 ? (
        <p className="mt-1 text-xs opacity-60">{t('metrics.none')}</p>
      ) : (
        <ul className="mt-1 space-y-1 text-xs">
          {data.bridges.slice(0, 10).map((b) => (
            <li key={b.id} className="flex items-center gap-2">
              <span>{b.id}</span>
              <span className="opacity-70">
                {t('metrics.bridge-row', { count: b.componentsAdded })}
              </span>
              {onOpenPage ? (
                <button
                  type="button"
                  className="min-h-9 underline"
                  onClick={() => onOpenPage(b.id)}
                >
                  {t('metrics.open-page')}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-4 text-xs font-medium">{t('metrics.bottlenecks')}</h3>
      <p className="mt-1 text-xs opacity-60">{t('metrics.bottlenecks-definition')}</p>
      {data.bottlenecks.length === 0 ? (
        <p className="mt-1 text-xs opacity-60">{t('metrics.none')}</p>
      ) : (
        <ul className="mt-1 space-y-1 text-xs">
          {data.bottlenecks.map((b) => (
            <li key={b.id} className="flex items-center gap-2">
              <span>{b.title || b.id}</span>
              <span className="opacity-70">
                {t('metrics.bottleneck-row', { rank: b.rank, share: pct(b.share) })}
              </span>
              {onOpenPage ? (
                <button
                  type="button"
                  className="min-h-9 underline"
                  onClick={() => onOpenPage(b.id)}
                >
                  {t('metrics.open-page')}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-4 text-xs font-medium">{t('metrics.orphans')}</h3>
      {data.orphans.length === 0 ? (
        <p className="mt-1 text-xs opacity-60">{t('metrics.none')}</p>
      ) : (
        <ul className="mt-1 space-y-1 text-xs">
          {data.orphans.slice(0, 10).map((o) => (
            <li key={o.id}>{o.title || o.id}</li>
          ))}
        </ul>
      )}

      {data.brokenLinks.length > 0 && (
        <>
          <h3 className="mt-4 text-xs font-medium">{t('metrics.broken')}</h3>
          <ul className="mt-1 space-y-1 text-xs">
            {data.brokenLinks.map((b) => (
              <li key={b.id}>{`${b.title || b.id}: ${b.count}`}</li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {(['bridges', 'orphans', 'pairs', 'broken-links'] as GraphReportKind[]).map((kind) => (
          <button
            key={kind}
            type="button"
            className="min-h-9 rounded-lg border border-neutral-300/70 px-2 text-xs dark:border-neutral-600/70"
            onClick={() => onOpenReport?.(kind)}
          >
            {t(`report.${kind}`)}
          </button>
        ))}
      </div>
      {report === null ? null : <GraphReportView report={report} onClose={onCloseReport} t={t} />}

      {data.crossPairs.length > 0 && (
        <>
          <h3 className="mt-4 text-xs font-medium">{t('metrics.cross')}</h3>
          <ul className="mt-1 space-y-1 text-xs">
            {data.crossPairs.map((p) => (
              <li key={`${p.a}-${p.b}`}>{`${p.a} / ${p.b}: ${p.shared}`}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** The panel as the app mounts it: one read of the metrics route. */
export function GraphMetricsPanel({
  workspaceId = '',
  onOpenPage,
  requestedReport = null,
  t,
}: {
  workspaceId?: string
  onOpenPage?: (pageId: string) => void
  /**
   * A report another panel asked for, for example a graph insight card's action. Each request is a
   * new object, so asking for the same report twice opens it again.
   */
  requestedReport?: { kind: GraphReportKind; at: number } | null
  t?: Translate
}) {
  const translate = t ?? t0
  const [data, setData] = useState<GraphMetricsPayload | null>(null)
  const [failed, setFailed] = useState(false)
  const [report, setReport] = useState<GraphReport | null>(null)

  const load = useCallback(async () => {
    if (!workspaceId) return
    try {
      setData(await apiGet<GraphMetricsPayload>('/api/pages/graph/metrics', { workspaceId }))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  // The report renders below the metrics, which is a long panel: without this the action that asked
  // for it would look like it did nothing.
  useEffect(() => {
    if (!report) return
    document.querySelector('[data-testid="graph-report"]')?.scrollIntoView({ block: 'start' })
  }, [report])

  const openReport = useCallback(
    async (kind: GraphReportKind) => {
      if (!workspaceId) return
      try {
        setReport(await apiGet<GraphReport>(REPORT_PATH[kind], { workspaceId }))
        setFailed(false)
      } catch {
        setFailed(true)
      }
    },
    [workspaceId],
  )

  // A request from another panel opens that report here. Declared after `openReport` so the effect
  // runs against the callback it calls.
  useEffect(() => {
    if (!requestedReport) return
    void openReport(requestedReport.kind)
  }, [requestedReport, openReport])

  if (failed)
    return (
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {translate('metrics.failed')}
        </p>
        <Button variant="secondary" onClick={() => void load()}>
          {translate('metrics.retry')}
        </Button>
      </div>
    )
  if (data === null) return null
  return (
    <GraphMetricsView
      data={data}
      report={report}
      onOpenReport={(kind) => void openReport(kind)}
      onCloseReport={() => setReport(null)}
      onOpenPage={onOpenPage}
      t={translate}
    />
  )
}
