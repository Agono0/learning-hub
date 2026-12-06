'use client'

/**
 * Alternate routes between two notes (spec 05.41 KNW-543).
 *
 * The graph shows one shape; it does not say whether two notes are joined by
 * more than one way through. This panel answers that: the shortest route first,
 * then up to three further routes that share no middle note with it or with
 * each other, each as a chain of note titles a reader can open. When no
 * further route exists the panel says why, because "no alternate" and "no route
 * at all" are different answers and a reader needs to know which one they got.
 *
 * The graph is handed in by the graph view, which already loaded it. The page
 * list is read here only for note titles and update times: the recency tie-break
 * orders alternates of the same length by the most recently updated note on the
 * route.
 */
import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ALT_PATH_VISITED_CAP,
  MAX_ALTERNATES,
  alternatePaths,
  type AlternateReason,
} from '@learning-hub/core/knowledge-graph/path-alt'
import type { LinkGraph } from '@learning-hub/core/pages/link-graph'
import { apiGet } from '@/lib/transport'
import { loadActiveWorkspaceId } from '@/lib/active-workspace'
import { useStoredSetting } from '@/lib/settings-store'
import { pageLink } from '@/lib/page-navigation'
import { Panel } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import './knowledge-lane-catalogs'

interface PageRow {
  id: string
  title: string
  updatedAt?: string | null
}

/** `pick` is the panel's own state: two notes have not been chosen yet. */
export type RouteReason = AlternateReason | 'pick'

export interface RouteView {
  nodes: string[]
  titles: string[]
  steps: number
}

export interface RouteSummary {
  routes: RouteView[]
  reason: RouteReason
}

/**
 * The routes between two notes, with their titles, or the reason there are
 * none. Pure: the graph, the endpoints and the update times are all passed in.
 */
export function routeSummary(
  graph: LinkGraph | null,
  from: string,
  to: string,
  updatedAt: ReadonlyMap<string, number> = new Map(),
): RouteSummary {
  if (!graph || from === '' || to === '') return { routes: [], reason: 'pick' }
  const titles = new Map(graph.nodes.map((node) => [node.id, node.title]))
  const result = alternatePaths(graph, from, to, { max: MAX_ALTERNATES, updatedAt })
  return {
    routes: result.paths.map((path) => ({
      nodes: path.nodes,
      titles: path.nodes.map((id) => titles.get(id) ?? id),
      steps: path.steps,
    })),
    reason: result.reason,
  }
}

export function AlternateRoutesPanel({
  graph,
  initialFrom = '',
  initialTo = '',
}: {
  graph: LinkGraph | null
  /** The two endpoints can be handed in, so a link can open the panel on a pair. */
  initialFrom?: string
  initialTo?: string
}) {
  const uiLocale = useStoredSetting<string>('language.locale')
  const translator = useAppTranslator(uiLocale)
  const t = useMemo(
    () => (key: string, params?: Record<string, string | number>) => translator.t(key, params),
    [translator],
  )

  const [workspaceId, setWorkspaceId] = useState('')

  // `/api/pages` refuses any request without a workspace id (`pageScope`, pages/route.ts:81), so
  // this list never arrived and the screen said "The notes could not be loaded" on every load
  // (#3004). The id comes from the house resolver the sites and glossary screens use: the
  // remembered workspace when it is one the account can see, else the first visible one.
  useEffect(() => {
    let alive = true
    void loadActiveWorkspaceId()
      .then((id) => {
        if (alive) setWorkspaceId(id)
      })
      .catch(() => {
        if (alive) setWorkspaceId('')
      })
    return () => {
      alive = false
    }
  }, [])

  const pagesQ = useQuery({
    queryKey: ['pages', workspaceId],
    queryFn: () =>
      apiGet<{ pages: PageRow[] }>(`/api/pages?workspaceId=${encodeURIComponent(workspaceId)}`),
    enabled: workspaceId !== '',
  })
  const updatedAt = useMemo(() => {
    const map = new Map<string, number>()
    for (const page of pagesQ.data?.pages ?? []) {
      if (page.updatedAt) map.set(page.id, new Date(page.updatedAt).getTime())
    }
    return map
  }, [pagesQ.data])

  const [from, setFrom] = useState(initialFrom)
  const [to, setTo] = useState(initialTo)

  const summary = useMemo(
    () => routeSummary(graph, from, to, updatedAt),
    [graph, from, to, updatedAt],
  )
  const nodes = graph?.nodes ?? []

  return (
    <Panel className="space-y-3 p-4" data-testid="alternate-routes">
      <h2 className="text-sm font-semibold">{t('note-graph.alt.title')}</h2>
      <p className="text-xs text-tertiary">{t('note-graph.alt.hint')}</p>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col text-xs text-secondary">
          {t('note-graph.alt.fromLabel')}
          <select
            data-testid="alt-from"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="mt-1 rounded-lg border border-subtle bg-transparent px-2 py-1 text-sm"
          >
            <option value="">{t('note-graph.alt.choose')}</option>
            {nodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.title || t('note-graph.alt.untitled')}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-xs text-secondary">
          {t('note-graph.alt.toLabel')}
          <select
            data-testid="alt-to"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="mt-1 rounded-lg border border-subtle bg-transparent px-2 py-1 text-sm"
          >
            <option value="">{t('note-graph.alt.choose')}</option>
            {nodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.title || t('note-graph.alt.untitled')}
              </option>
            ))}
          </select>
        </label>
      </div>

      {pagesQ.isError ? (
        // The routes come from the graph the page handed in, so the panel can still answer; what it
        // cannot do is name the notes. Say that, instead of drawing bare ids as titles (#4021).
        <LoadFailure
          error={pagesQ.error}
          what={t('note-graph.alt.title')}
          onRetry={() => void pagesQ.refetch()}
        />
      ) : null}

      <p className="text-sm" data-testid="alt-reason">
        {t(
          `note-graph.alt.reason.${summary.reason}`,
          // The visited cap is the value the sentence reports, so it travels as a
          // parameter rather than being written into the copy.
          summary.reason === 'limit' ? { count: ALT_PATH_VISITED_CAP } : undefined,
        )}
      </p>

      {summary.routes.length > 0 && (
        <ol className="space-y-2" data-testid="alt-routes">
          {summary.routes.map((route, index) => (
            <li key={route.nodes.join('>')} className="text-sm" data-testid="alt-route">
              <p className="text-xs text-tertiary">
                {index === 0
                  ? t('note-graph.alt.shortest')
                  : t('note-graph.alt.alternate', { n: index })}
                {' · '}
                {t('note-graph.alt.hops', { count: route.steps })}
              </p>
              <p dir="auto" className="flex flex-wrap items-center gap-1">
                {route.nodes.map((id, at) => (
                  <span key={`${id}-${at}`} className="flex items-center gap-1">
                    {at > 0 && <span aria-hidden="true">→</span>}
                    <a className="text-ac-text underline" href={pageLink(id)}>
                      {route.titles[at]}
                    </a>
                  </span>
                ))}
              </p>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}

export default AlternateRoutesPanel
