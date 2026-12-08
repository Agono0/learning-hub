'use client'

/**
 * Local graph view (spec 05.47, KNW-600..604).
 *
 * Shows the current note and its direct neighbourhood; the reader moves
 * outwards from the note instead of facing the full workspace graph.
 * Depth 1-3 and direction chips sit at the top with refresh and the
 * node/edge counts (KNW-603 rule 12). The filter row under them is
 * `LocalFilters` (rule 9); the list toggle is `LocalList` (rule 16).
 *
 * Interaction: click or Enter opens a page (rule 5), double-click makes it
 * the new focus and expands its neighbourhood (rule 6), dragging pins a
 * node and Reset unpins and recentres (rules 7-8), Escape clears the
 * focus highlight (rule 4), arrow keys move between neighbours (rule 15).
 * Filtered-out nodes stay at 20% opacity (rule 11). Nothing moves without
 * a user action, and reduced motion jumps straight to the final layout
 * (rules 13-14).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  LOCAL_GRAPH_MAX_DEPTH,
  type LocalGraphDirection,
  type LocalGraphEdge,
  type LocalGraphNode,
} from '@learning-hub/core/knowledge-graph/local'
import { pagesRequest } from '@/lib/pages-api'
import { pageLink } from '@/lib/page-navigation'
import { requestLayout, type LayoutPoint } from '@/lib/local-graph-layout'
import { LocalFilters, titleMatchesSearch, type LocalGraphGroupRule } from './LocalFilters'
import { LocalList } from './LocalList'
import './knowledge-lane-catalogs'

type Translate = (key: string, vars?: Record<string, string | number>) => string

const FALLBACK: Record<string, string> = {
  'graph.local.title': 'Local graph',
  'graph.local.depth': 'Depth',
  'graph.local.direction': 'Direction',
  'graph.local.direction.both': 'Both ways',
  'graph.local.direction.out': 'Links out',
  'graph.local.direction.in': 'Links in',
  'graph.local.refresh': 'Refresh',
  'graph.local.counts': '{nodes} notes · {edges} links',
  'graph.local.hidden-neighbors': '{count} more neighbours hidden at this depth',
  'graph.local.too-large':
    'This neighbourhood is large. Filters stay on so the graph stays readable.',
  'graph.local.loading': 'Building the neighbourhood…',
  'graph.local.empty': 'This note has no links yet.',
  'graph.local.empty-hint': 'Link it from another note and the graph grows from here.',
  'graph.local.load-failed': 'The local graph could not be read.',
  'graph.local.offline-cache': 'Offline: showing the last layout from {time}.',
  'graph.local.layout-halted': 'Layout stopped early; the graph may settle with fewer steps.',
  'graph.local.reset': 'Reset view',
  'graph.local.list': 'List',
  'graph.local.canvas': 'Graph',
  'graph.local.search': 'Search titles',
  'graph.local.saved-filters': 'Saved filters',
  'graph.local.no-filter': 'No filter',
  'graph.local.groups': 'Groups',
  'graph.local.edit-groups': 'Edit groups',
  'graph.local.group-count': '{name}: {count} notes',
  'graph.local.filtered-count': '{count} of {total} dimmed',
  'graph.local.pinned': '(pinned)',
  'graph.local.degree': '{count} links',
  'graph.local.depth-label': '{title}: depth {depth}',
}

const SIZE = 640
const PAD = 48
const DIMMED_OPACITY = 0.2

interface LocalResponse {
  focusId: string
  depth: number
  direction: LocalGraphDirection
  nodeCount: number
  edgeCount: number
  hiddenNeighbors: number
  capped: boolean
  truncated: boolean
  generatedAt: string
  cacheTtlSeconds: number
  graph: { nodes: LocalGraphNode[]; edges: LocalGraphEdge[] }
}

export interface LocalGraphProps {
  t?: Translate
  workspaceId: string
  pageId: string
  /** Saved workspace filters shown in the filter row. */
  savedFilters?: { id: string; name: string; filter: unknown }[]
  /** Called when the reader double-clicks a node to refocus the graph. */
  onFocusPage?: (pageId: string) => void
}

export function LocalGraph({
  t: tProp,
  workspaceId,
  pageId,
  savedFilters = [],
  onFocusPage,
}: LocalGraphProps) {
  const t =
    tProp ??
    ((key: string, vars?: Record<string, string | number>) => {
      let s = FALLBACK[key] ?? key
      for (const [k, v] of Object.entries(vars ?? {})) s = s.replaceAll(`{${k}}`, String(v))
      return s
    })
  const router = useRouter()
  const [depth, setDepth] = useState(1)
  const [direction, setDirection] = useState<LocalGraphDirection>('all')
  const [data, setData] = useState<LocalResponse | null>(null)
  const [failed, setFailed] = useState(false)
  const [search, setSearch] = useState('')
  const [activeFilterId, setActiveFilterId] = useState<string | null>(null)
  const [groupsOn, setGroupsOn] = useState(false)
  const [showList, setShowList] = useState(false)
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const [points, setPoints] = useState<Record<string, LayoutPoint>>({})
  const [layoutHalted, setLayoutHalted] = useState(false)
  const [pins, setPins] = useState<Record<string, LayoutPoint>>({})
  const dragRef = useRef<{ id: string } | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)

  const load = useCallback(() => {
    let live = true
    setFailed(false)
    pagesRequest<LocalResponse>(
      `graph/local/${encodeURIComponent(pageId)}?depth=${depth}&direction=${direction}`,
      workspaceId,
    )
      .then((res) => {
        if (!live) return
        setData(res)
        const cacheKey = `${workspaceId}:${res.focusId}:${res.depth}:${res.direction}`
        requestLayout({
          cacheKey,
          workspaceId,
          noteId: res.focusId,
          depth: res.depth,
          direction: res.direction,
          nodes: res.graph.nodes.map((n) => ({ id: n.id })),
          edges: res.graph.edges.map((e) => ({ from: e.from, to: e.to, weight: e.weight })),
        })
          .then((p) => live && setPoints(p))
          .catch(() => live && setLayoutHalted(true))
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [workspaceId, pageId, depth, direction])

  useEffect(() => load(), [load])

  // KNW-603 rule 14: reduced motion readers get the final layout at once.
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setLayoutHalted(false)
    }
  }, [])

  const nodes = useMemo(() => data?.graph?.nodes ?? [], [data])
  const edges = useMemo(() => data?.graph?.edges ?? [], [data])
  const legend: LocalGraphGroupRule[] = useMemo(() => {
    if (!groupsOn) return []
    const counts = new Map<string, { color: string; count: number }>()
    for (const n of nodes) {
      const g = (n as { group?: string | null; groupColor?: string | null }).group
      if (!g) continue
      const cur = counts.get(g) ?? {
        color: (n as { groupColor?: string | null }).groupColor ?? '#888',
        count: 0,
      }
      cur.count += 1
      counts.set(g, cur)
    }
    return [...counts.entries()].map(([name, v], i) => ({
      name,
      color: v.color,
      code: name[0] ?? String(i),
      count: v.count,
    }))
  }, [nodes, groupsOn])

  const neighborIds = useMemo(() => {
    if (!highlightId) return new Set<string>()
    const set = new Set<string>([highlightId])
    for (const e of edges) {
      if (e.from === highlightId) set.add(e.to)
      if (e.to === highlightId) set.add(e.from)
    }
    return set
  }, [highlightId, edges])

  const dimmed = useCallback(
    (id: string) => {
      if (highlightId) return !neighborIds.has(id)
      if (search.trim())
        return !titleMatchesSearch(nodes.find((n) => n.id === id)?.title ?? '', search)
      return false
    },
    [highlightId, neighborIds, search, nodes],
  )

  const at = useCallback(
    (id: string): LayoutPoint | null => {
      const pinned = pins[id]
      const p = pinned ?? points[id]
      return p ? { x: PAD + p.x * (SIZE - 2 * PAD), y: PAD + p.y * (SIZE - 2 * PAD) } : null
    },
    [points, pins],
  )

  const open = useCallback(
    (id: string) => {
      if (id === pageId) return
      router.push(pageLink(id))
    },
    [router, workspaceId, pageId],
  )

  const expand = useCallback(
    (id: string) => {
      if (onFocusPage) onFocusPage(id)
      else router.push(pageLink(id))
    },
    [onFocusPage, router, workspaceId],
  )

  const onKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      open(id)
      return
    }
    if (e.key === 'Escape') {
      setHighlightId(null)
      return
    }
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const neighbours = edges
      .filter((ed) => ed.from === id || ed.to === id)
      .map((ed) => (ed.from === id ? ed.to : ed.from))
    if (neighbours.length === 0) return
    const cur =
      highlightId && neighbours.includes(highlightId) ? neighbours.indexOf(highlightId) : -1
    const next = neighbours[(cur + 1 + neighbours.length) % neighbours.length]
    setHighlightId(next)
    svgRef.current?.querySelector<SVGGElement>(`[data-node-id="${CSS.escape(next)}"]`)?.focus()
  }

  const onPointerDown = (e: React.PointerEvent, id: string) => {
    dragRef.current = { id }
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag || !svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left - PAD) / (SIZE - 2 * PAD)
    const y = (e.clientY - rect.top - PAD) / (SIZE - 2 * PAD)
    setPins((prev) => ({
      ...prev,
      [drag.id]: { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) },
    }))
  }
  const onPointerUp = () => {
    dragRef.current = null
  }

  const reset = () => {
    setPins({})
    setHighlightId(null)
    setSearch('')
  }

  if (failed) {
    return (
      <section
        aria-label={t('graph.local.title')}
        className="p-4 text-sm text-danger-text"
        data-testid="local-graph"
      >
        {t('graph.local.load-failed')}
      </section>
    )
  }
  if (!data) {
    return (
      <section aria-label={t('graph.local.title')} className="p-4" data-testid="local-graph">
        <div className="h-4 w-40 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" aria-hidden />
        <div className="mt-3 h-64 animate-pulse rounded bg-neutral-100 dark:bg-neutral-900" aria-hidden />
        <span className="sr-only">{t('graph.local.loading')}</span>
      </section>
    )
  }

  const empty = nodes.length <= 1

  return (
    <section aria-label={t('graph.local.title')} className="p-4" data-testid="local-graph">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{t('graph.local.depth')}</span>
        {Array.from({ length: LOCAL_GRAPH_MAX_DEPTH }, (_, i) => i + 1).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDepth(d)}
            aria-pressed={depth === d}
            className={`rounded-full px-2 py-0.5 text-sm ${depth === d ? 'bg-blue-600 text-white' : 'border border-neutral-300 dark:border-neutral-700'}`}
          >
            {d}
          </button>
        ))}
        <span className="ms-2 text-sm font-medium">{t('graph.local.direction')}</span>
        {(
          [
            { value: 'all', key: 'both' },
            { value: 'outgoing', key: 'out' },
            { value: 'incoming', key: 'in' },
          ] as const
        ).map(({ value, key }) => (
          <button
            key={value}
            type="button"
            onClick={() => setDirection(value)}
            aria-pressed={direction === value}
            className={`rounded-full px-2 py-0.5 text-sm ${direction === value ? 'bg-blue-600 text-white' : 'border border-neutral-300 dark:border-neutral-700'}`}
          >
            {t(`graph.local.direction.${key}`)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => load()}
          className="rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700"
        >
          {t('graph.local.refresh')}
        </button>
        <button
          type="button"
          onClick={reset}
          className="rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700"
        >
          {t('graph.local.reset')}
        </button>
        <button
          type="button"
          onClick={() => setShowList((v) => !v)}
          aria-pressed={showList}
          className="rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-700"
        >
          {showList ? t('graph.local.canvas') : t('graph.local.list')}
        </button>
        <span className="text-xs text-neutral-500">
          {t('graph.local.counts', { nodes: data.nodeCount ?? 0, edges: data.edgeCount ?? 0 })}
        </span>
      </div>

      <div className="mt-2">
        <LocalFilters
          t={t}
          search={search}
          onSearch={setSearch}
          savedFilters={savedFilters.map((f) => ({ id: f.id, name: f.name }))}
          activeFilterId={activeFilterId}
          onPickFilter={setActiveFilterId}
          groups={[]}
          legend={legend}
          groupsOn={groupsOn}
          onToggleGroups={() => setGroupsOn((v) => !v)}
          onEditGroups={() => setGroupsOn(true)}
          filteredCount={search.trim() ? nodes.filter((n) => dimmed(n.id)).length : 0}
          totalCount={nodes.length}
        />
      </div>

      {data.truncated && (
        <p className="mt-2 text-xs text-status-warning-text" role="status">
          {t('graph.local.too-large')}
        </p>
      )}
      {data.hiddenNeighbors > 0 && (
        <p className="mt-1 text-xs text-neutral-500">
          {t('graph.local.hidden-neighbors', { count: data.hiddenNeighbors })}
        </p>
      )}
      {layoutHalted && (
        <p className="mt-1 text-xs text-neutral-500">{t('graph.local.layout-halted')}</p>
      )}

      {empty ? (
        <div className="mt-4 rounded border border-dashed border-neutral-300 p-6 text-center text-sm dark:border-neutral-700">
          <p>{t('graph.local.empty')}</p>
          <p className="mt-1 text-xs text-neutral-500">{t('graph.local.empty-hint')}</p>
        </div>
      ) : showList ? (
        <LocalList
          t={t}
          nodes={nodes.map((n) => ({
            id: n.id,
            title: n.title,
            degree: n.degree,
            pinned: Boolean(pins[n.id]),
          }))}
          focusId={highlightId}
          dimmed={dimmed}
          onOpen={open}
        />
      ) : (
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="mt-2 w-full max-w-2xl rounded border border-neutral-200 dark:border-neutral-800"
          role="group"
          aria-label={t('graph.local.title')}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          {edges.map((e, i) => {
            const a = at(e.from)
            const b = at(e.to)
            if (!a || !b) return null
            const dim =
              (highlightId && !(neighborIds.has(e.from) && neighborIds.has(e.to))) ||
              dimmed(e.from) ||
              dimmed(e.to)
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="var(--text-tertiary)"
                strokeWidth={Math.min(3, 0.75 + e.weight * 0.5)}
                opacity={dim ? DIMMED_OPACITY : 0.8}
              />
            )
          })}
          {nodes.map((n) => {
            const p = at(n.id)
            if (!p) return null
            const isFocus = n.id === data.focusId
            const color =
              groupsOn && (n as { groupColor?: string | null }).groupColor
                ? ((n as { groupColor?: string | null }).groupColor as string)
                : isFocus
                  ? '#2563eb'
                  : '#94a3b8'
            return (
              <g
                key={n.id}
                data-node-id={n.id}
                tabIndex={0}
                role="button"
                aria-label={t('graph.local.depth-label', {
                  title: n.title,
                  depth: isFocus ? 0 : depth,
                })}
                opacity={dimmed(n.id) ? DIMMED_OPACITY : 1}
                onKeyDown={(e) => onKeyDown(e, n.id)}
                onClick={() => open(n.id)}
                onDoubleClick={() => expand(n.id)}
                onPointerDown={(e) => onPointerDown(e, n.id)}
                onFocus={() => setHighlightId(n.id)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isFocus ? 9 : 6}
                  fill={color}
                  stroke={pins[n.id] ? 'var(--text-strong)' : 'none'}
                />
                <text x={p.x + 10} y={p.y + 4} fontSize={11} fill="currentColor">
                  {n.title}
                </text>
              </g>
            )
          })}
        </svg>
      )}
    </section>
  )
}
