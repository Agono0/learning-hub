'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'

const FALLBACK: Record<string, string> = {
  'metrics.title': 'Graph metrics',
  'metrics.pages': '{count} pages, {linked} with links',
  'metrics.connections': '{connections} connections over {links} links',
  'metrics.density': 'Density {density}',
  'metrics.clustering': 'Clustering {value}',
  'metrics.components': '{count} separate groups',
  'metrics.topics': 'Topics',
  'metrics.topic-row': '{name}: {count} pages',
  'metrics.pairs': '{count} pairs',
  'metrics.singletons': '{count} pages on their own',
  'metrics.bridges': 'Pages that hold the graph together',
  'metrics.bridges-too-small': 'Too few pages to look for bridge pages yet.',
  'metrics.bottlenecks': 'Pages most paths run through',
  'metrics.orphans': 'Pages with no links',
  'metrics.broken': 'Pages with broken links',
  'metrics.cross': 'Pairs worth linking across topics',
  'metrics.none': 'Nothing here yet.',
  'metrics.failed': 'The graph metrics could not be read.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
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

const pct = (v: number) => `${Math.round(v * 100)}%`

/** The metrics as they render, from one payload. */
export function GraphMetricsView({ data, t = t0 }: { data: GraphMetricsPayload; t?: Translate }) {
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
      {'tooSmall' in data.bridges ? (
        <p className="mt-1 text-xs opacity-60">{t('metrics.bridges-too-small')}</p>
      ) : data.bridges.length === 0 ? (
        <p className="mt-1 text-xs opacity-60">{t('metrics.none')}</p>
      ) : (
        <ul className="mt-1 space-y-1 text-xs">
          {data.bridges.slice(0, 10).map((b) => (
            <li key={b.id}>{`${b.id}: +${b.componentsAdded}`}</li>
          ))}
        </ul>
      )}

      <h3 className="mt-4 text-xs font-medium">{t('metrics.bottlenecks')}</h3>
      {data.bottlenecks.length === 0 ? (
        <p className="mt-1 text-xs opacity-60">{t('metrics.none')}</p>
      ) : (
        <ul className="mt-1 space-y-1 text-xs">
          {data.bottlenecks.map((b) => (
            <li key={b.id}>{`${b.title || b.id}: ${pct(b.share)}`}</li>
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
  t,
}: {
  workspaceId?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [data, setData] = useState<GraphMetricsPayload | null>(null)
  const [failed, setFailed] = useState(false)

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

  if (failed)
    return (
      <p role="alert" className="mt-4 text-xs text-rose-600 dark:text-rose-400">
        {translate('metrics.failed')}
      </p>
    )
  if (data === null) return null
  return <GraphMetricsView data={data} t={translate} />
}
