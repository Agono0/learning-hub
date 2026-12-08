'use client'

/**
 * Graph view (Obsidian parity): the pages of the active workspace as nodes and the links between
 * them as edges. SVG, not canvas, so every node is a real focusable link for keyboard and screen
 * reader users. Search dims the pages that do not match, "Orphans" shows or hides pages with no
 * links, and a click or Enter opens the page. The layout is the deterministic one from core.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { GRAPH_VIEW_LIMIT, layoutForceGraph } from '@learning-hub/core/pages/index'
import {
  applyFilter,
  assignGroups,
  filterEdges,
  type GraphFilter,
  type GraphGroup,
  type GraphNodeFacts,
} from '@learning-hub/core/knowledge-graph/filter'
import { FilterPanel } from '@/components/graph/FilterPanel'
import { readDeviceStorage } from '@/lib/device-storage'
import { Groups } from '@/components/graph/Groups'
import {
  DEFAULT_DISPLAY,
  Display,
  displayForReducedMotion,
  nodeSizePx,
  type DisplayOptions,
} from '@/components/graph/Display'
import { pagesRequest } from '@/lib/pages-api'
import { pageLink } from '@/lib/page-navigation'
import { resolveWorkspaceId } from '@/lib/notes-actions'
import { useStoredSetting } from '@/lib/settings-store'
import { LocalGraph } from '@/components/knowledge/LocalGraph'
import { useAppTranslator } from '@/lib/use-app-translator'
import { AlternateRoutesPanel } from '@/components/knowledge/AlternateRoutesPanel'
import './pages-lane-catalogs'

interface GraphNode {
  id: string
  title: string
  degree: number
  kind?: string | null
  createdAt?: string | null
  updatedAt?: string | null
  tags?: string[]
  properties?: Record<string, unknown>
}
interface GraphEdge {
  from: string
  to: string
  weight: number
}

/** The ten group color names mapped to concrete hues for the SVG fills (KNW-361 rule 6 keeps the letter code). */
const GROUP_HUES: Record<string, string> = {
  red: '#ef4444',
  orange: '#f97316',
  yellow: '#eab308',
  green: '#22c55e',
  teal: '#14b8a6',
  blue: '#3b82f6',
  purple: '#a855f7',
  pink: '#ec4899',
  brown: '#a16207',
  gray: '#9ca3af',
}

const WORKSPACE_KEY = 'pages-active-workspace'
const SIZE = 640
const PAD = 40

export function NoteGraphView() {
  const router = useRouter()
  const uiLocale = useStoredSetting<string>('language.locale')
  const translator = useAppTranslator(uiLocale)
  const t = useMemo(
    () => (key: string, params?: Record<string, string | number>) => translator.t(key, params),
    [translator],
  )
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [mode, setMode] = useState<'workspace' | 'local'>('workspace')
  const [focusPageId, setFocusPageId] = useState<string | null>(null)
  const [graph, setGraph] = useState<{ nodes: GraphNode[]; edges: GraphEdge[] } | null>(null)
  const [failed, setFailed] = useState(false)
  // Bumped by the retry control: the load effect runs again on the same workspace.
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState('')
  const [orphans, setOrphans] = useState(true)
  // The graph controls cluster (KNW-360/361/365): filter, groups and display options.
  const [graphFilter, setGraphFilter] = useState<GraphFilter>({ combine: 'all', conditions: [] })
  const [edgesToHidden, setEdgesToHidden] = useState(false)
  const [graphGroups, setGraphGroups] = useState<GraphGroup[]>([])
  const [displayOpts, setDisplayOpts] = useState<DisplayOptions>(() =>
    displayForReducedMotion(DEFAULT_DISPLAY),
  )
  const [listView, setListView] = useState(false)

  // A `?page=` deep link picks the local graph's focus page (read once on
  // mount so the component stays a plain client component).
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('page')
    if (param) {
      setFocusPageId(param)
      setMode('local')
    }
  }, [])

  useEffect(() => {
    // Bumped by the retry control: the read runs again on the same workspace and nothing else
    // changes, so the counter is read here rather than listed as a dependency nothing uses.
    void attempt
    let live = true
    setFailed(false)
    resolveWorkspaceId(pagesRequest, readDeviceStorage(WORKSPACE_KEY))
      .then((id) => {
        if (!live) return
        setWorkspaceId(id)
        return id
          ? pagesRequest<{ nodes: GraphNode[]; edges: GraphEdge[] }>('pages/graph', id)
          : { nodes: [], edges: [] }
      })
      .then((g) => {
        if (live && g) setGraph(g)
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [attempt])

  // One ranking per graph payload, read by both the default focus below and the drawn set. The
  // order is the same stable sort, so filtering it keeps the same ties in the same order as
  // sorting the filtered pool did.
  const ranked = useMemo(
    () => (graph ? [...graph.nodes].sort((a, b) => b.degree - a.degree) : []),
    [graph],
  )

  // The local view needs a focus page; default to the most linked page so
  // it never opens empty.
  const localFocus = focusPageId ?? (ranked.length > 0 ? ranked[0].id : null)

  const shown = useMemo(() => {
    if (!graph) return { nodes: [] as GraphNode[], edges: [] as GraphEdge[], total: 0 }
    const pool = ranked.filter((n) => orphans || n.degree > 0)
    // Past the cap the best linked pages stay; the count below says so.
    const nodes = pool.slice(0, GRAPH_VIEW_LIMIT)
    const keep = new Set(nodes.map((n) => n.id))
    return {
      nodes,
      edges: graph.edges.filter((e) => keep.has(e.from) && keep.has(e.to)),
      total: pool.length,
    }
  }, [graph, ranked, orphans])

  const positions = useMemo(() => layoutForceGraph(shown.nodes, shown.edges), [shown])

  // The controls read the nodes as filter facts; the payload carries kind, times and properties.
  const facts: GraphNodeFacts[] = useMemo(
    () =>
      shown.nodes.map((n) => ({
        id: n.id,
        title: n.title,
        degree: n.degree,
        tags: n.tags ?? [],
        createdAt: n.createdAt ?? null,
        updatedAt: n.updatedAt ?? null,
        kind: n.kind ?? null,
        properties: n.properties ?? {},
      })),
    [shown],
  )
  const matched = useMemo(() => applyFilter(facts, graphFilter, Date.now()), [facts, graphFilter])
  const visibleEdges = useMemo(
    () => filterEdges(shown.edges, matched, edgesToHidden),
    [shown, matched, edgesToHidden],
  )
  const grouping = useMemo(() => assignGroups(facts, graphGroups, Date.now()), [facts, graphGroups])
  const hueByNode = useMemo(() => {
    const colorOf = new Map(graphGroups.map((g) => [g.name, g.color]))
    const out = new Map<string, string>()
    for (const [id, name] of grouping.groupByNode) {
      const color = colorOf.get(name)
      if (color) out.set(id, GROUP_HUES[color] ?? color)
    }
    return out
  }, [grouping, graphGroups])
  const drawnNodes = useMemo(() => shown.nodes.filter((n) => matched.has(n.id)), [shown, matched])
  const maxDegree = useMemo(() => Math.max(1, ...drawnNodes.map((n) => n.degree)), [drawnNodes])
  const showLabels =
    displayOpts.labels === 'always' || (displayOpts.labels === 'zoom' && drawnNodes.length <= 24)
  const needle = query.trim().toLocaleLowerCase()
  const matches = (n: GraphNode) => !needle || n.title.toLocaleLowerCase().includes(needle)
  const at = (id: string) => {
    const p = positions.get(id)
    return p ? { x: PAD + p.x * (SIZE - 2 * PAD), y: PAD + p.y * (SIZE - 2 * PAD) } : null
  }

  return (
    <div className="mx-auto max-w-4xl p-4" data-testid="note-graph">
      <h1 className="text-xl font-semibold">Graph view</h1>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-1" role="group" aria-label={t('graph.local.title')}>
          <button
            type="button"
            onClick={() => setMode('workspace')}
            aria-pressed={mode === 'workspace'}
            className={`rounded-full px-3 py-1 text-sm ${mode === 'workspace' ? 'bg-blue-600 text-white' : 'border border-neutral-300 dark:border-neutral-700'}`}
          >
            {t('note-graph.mode.workspace')}
          </button>
          <button
            type="button"
            onClick={() => setMode('local')}
            aria-pressed={mode === 'local'}
            className={`rounded-full px-3 py-1 text-sm ${mode === 'local' ? 'bg-blue-600 text-white' : 'border border-neutral-300 dark:border-neutral-700'}`}
          >
            {t('note-graph.mode.local')}
          </button>
        </div>
        {/* The history of this graph: reachable from the graph itself, not only by its address. */}
        <Link
          href="/notes/graph/history"
          className="rounded-full border border-neutral-300 px-3 py-1 text-sm dark:border-neutral-700"
        >
          {t('note-graph.history')}
        </Link>
        <label className="text-sm">
          Find a page{' '}
          <input
            type="search"
            dir="auto"
            className="min-h-11 rounded border px-2"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input type="checkbox" checked={orphans} onChange={(e) => setOrphans(e.target.checked)} />
          {t('graph.orphans')}
        </label>
        {graph && (
          <p className="text-sm opacity-70" aria-live="polite">
            {t('graph.count', {
              shown: shown.nodes.length,
              total: shown.total,
              links: shown.edges.length,
            })}
          </p>
        )}
      </div>
      {failed && (
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-danger-text">
          {t('graph.failed')}
          <button
            type="button"
            className="min-h-11 underline"
            data-testid="graph-retry"
            onClick={() => setAttempt((n) => n + 1)}
          >
            {t('graph.retry')}
          </button>
        </p>
      )}
      {graph && graph.nodes.length === 0 && (
        <p className="mt-4 text-sm opacity-70">{t('graph.empty')}</p>
      )}

      {/* The controls cluster: filter, groups and display (KNW-360/361/365). */}
      {mode === 'workspace' && graph && graph.nodes.length > 0 && (
        <details className="mt-3 rounded border border-neutral-300 p-3 text-sm dark:border-neutral-700">
          <summary className="cursor-pointer font-medium">{t('graph.filter.title')}</summary>
          <div className="mt-3 flex flex-col gap-4">
            <FilterPanel
              t={t}
              filter={graphFilter}
              showEdgesToHidden={edgesToHidden}
              onChange={(next, show) => {
                setGraphFilter(next)
                setEdgesToHidden(show)
              }}
              matchedNothing={graphFilter.conditions.length > 0 && matched.size === 0}
            />
            <Groups t={t} groups={graphGroups} onChange={setGraphGroups} legend={grouping.legend} />
            <Display
              t={t}
              options={displayOpts}
              onChange={setDisplayOpts}
              listView={listView}
              onToggleListView={setListView}
            />
          </div>
        </details>
      )}
      {mode === 'local' && workspaceId && localFocus && (
        <div className="mt-2">
          {graph && graph.nodes.length > 1 && (
            <label className="text-sm">
              {t('note-graph.focus-page')}{' '}
              <select
                value={localFocus}
                onChange={(e) => setFocusPageId(e.target.value)}
                className="rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700"
              >
                {graph.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title || 'Untitled'}
                  </option>
                ))}
              </select>
            </label>
          )}
          <LocalGraph
            t={t}
            workspaceId={workspaceId}
            pageId={localFocus}
            onFocusPage={(id) => setFocusPageId(id)}
          />
        </div>
      )}
      {mode === 'workspace' && drawnNodes.length > 0 && listView && (
        <ul className="mt-4 space-y-1 text-sm" data-testid="note-graph-list">
          {drawnNodes.map((n) => (
            <li key={n.id}>
              <Link prefetch={false} href={pageLink(n.id)} className="underline">
                {n.title || 'Untitled'}
              </Link>{' '}
              <span className="opacity-70">{t('graph.local.degree', { count: n.degree })}</span>
            </li>
          ))}
        </ul>
      )}
      {mode === 'workspace' && drawnNodes.length > 0 && !listView && (
        <svg
          role="group"
          aria-label={t('graph.workspace.aria')}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="mt-4 w-full rounded-xl border"
        >
          {displayOpts.arrows && (
            <defs>
              <marker
                id="note-graph-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" opacity={0.5} />
              </marker>
            </defs>
          )}
          {visibleEdges.stubs.map((e) => {
            const a = at(e.from)
            const b = at(e.to)
            if (!a || !b) return null
            return (
              <line
                key={`stub-${e.from}-${e.to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="currentColor"
                opacity={0.15}
                strokeDasharray="4 4"
                strokeWidth={displayOpts.thickness}
              />
            )
          })}
          {visibleEdges.edges.map((e) => {
            const a = at(e.from)
            const b = at(e.to)
            if (!a || !b) return null
            return (
              <line
                key={`${e.from}-${e.to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="currentColor"
                opacity={needle ? 0.1 : 0.3}
                strokeWidth={displayOpts.thickness}
                markerEnd={displayOpts.arrows ? 'url(#note-graph-arrow)' : undefined}
              />
            )
          })}
          {drawnNodes.map((n) => {
            const p = at(n.id)
            if (!p) return null
            const hit = matches(n)
            const open = () => router.push(pageLink(n.id))
            const radius = nodeSizePx(n.degree, maxDegree, displayOpts)
            const hue = hueByNode.get(n.id)
            return (
              <g
                key={n.id}
                role="link"
                tabIndex={0}
                aria-label={`${n.title || 'Untitled'}, ${n.degree} links`}
                className="cursor-pointer focus:outline-none [&:focus-visible_circle]:stroke-[3] focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
                opacity={hit ? 1 : 0.2}
                onClick={open}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    open()
                  }
                }}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={radius}
                  fill={hue ?? 'currentColor'}
                  stroke={hue ?? 'currentColor'}
                  opacity={n.degree === 0 ? 0.5 : 0.8}
                />
                {showLabels && (
                  <text
                    x={p.x}
                    y={p.y + radius + 11}
                    fontSize="10"
                    textAnchor="middle"
                    fill="currentColor"
                    unicodeBidi="plaintext"
                  >
                    {(n.title || 'Untitled').length > 18
                      ? `${(n.title || 'Untitled').slice(0, 17)}…`
                      : n.title || 'Untitled'}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      )}

      <div className="mt-6">
        <AlternateRoutesPanel graph={graph} />
      </div>
    </div>
  )
}

export default NoteGraphView
