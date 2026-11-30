'use client'

/**
 * Graph view (Obsidian parity): the pages of the active workspace as nodes and the links between
 * them as edges. SVG, not canvas, so every node is a real focusable link for keyboard and screen
 * reader users. Search dims the pages that do not match, "Orphans" shows or hides pages with no
 * links, and a click or Enter opens the page. The layout is the deterministic one from core.
 */
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { GRAPH_VIEW_LIMIT, layoutForceGraph } from '@learning-hub/core/pages/index'
import { pagesRequest } from '@/lib/pages-api'
import { pageLink } from '@/lib/page-navigation'
import { resolveWorkspaceId } from '@/lib/notes-actions'

interface GraphNode {
  id: string
  title: string
  degree: number
}
interface GraphEdge {
  from: string
  to: string
  weight: number
}

const WORKSPACE_KEY = 'pages-active-workspace'
const SIZE = 640
const PAD = 40

export function NoteGraphView() {
  const router = useRouter()
  const [graph, setGraph] = useState<{ nodes: GraphNode[]; edges: GraphEdge[] } | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [orphans, setOrphans] = useState(true)

  useEffect(() => {
    let live = true
    resolveWorkspaceId(pagesRequest, window.localStorage.getItem(WORKSPACE_KEY))
      .then((id) =>
        id
          ? pagesRequest<{ nodes: GraphNode[]; edges: GraphEdge[] }>('pages/graph', id)
          : { nodes: [], edges: [] },
      )
      .then((g) => live && setGraph(g))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [])

  const shown = useMemo(() => {
    if (!graph) return { nodes: [] as GraphNode[], edges: [] as GraphEdge[], total: 0 }
    const pool = graph.nodes.filter((n) => orphans || n.degree > 0)
    // Past the cap the best linked pages stay; the count below says so.
    const nodes = [...pool].sort((a, b) => b.degree - a.degree).slice(0, GRAPH_VIEW_LIMIT)
    const keep = new Set(nodes.map((n) => n.id))
    return {
      nodes,
      edges: graph.edges.filter((e) => keep.has(e.from) && keep.has(e.to)),
      total: pool.length,
    }
  }, [graph, orphans])

  const positions = useMemo(() => layoutForceGraph(shown.nodes, shown.edges), [shown])
  const needle = query.trim().toLocaleLowerCase()
  const matches = (n: GraphNode) => !needle || n.title.toLocaleLowerCase().includes(needle)
  const at = (id: string) => {
    const p = positions.get(id)
    return p ? { x: PAD + p.x * (SIZE - 2 * PAD), y: PAD + p.y * (SIZE - 2 * PAD) } : null
  }

  return (
    <main className="mx-auto max-w-4xl p-4" data-testid="note-graph">
      <h1 className="text-xl font-semibold">Graph view</h1>
      <div className="mt-3 flex flex-wrap items-center gap-4">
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
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={orphans} onChange={(e) => setOrphans(e.target.checked)} />
          Orphans
        </label>
        {graph && (
          <p className="text-sm opacity-70" aria-live="polite">
            {shown.nodes.length} of {shown.total} pages, {shown.edges.length} links
          </p>
        )}
      </div>
      {failed && <p className="mt-4 text-sm text-rose-600">The graph could not be loaded.</p>}
      {graph && graph.nodes.length === 0 && (
        <p className="mt-4 text-sm opacity-70">No pages yet. Create one to start the graph.</p>
      )}
      {shown.nodes.length > 0 && (
        <svg
          role="group"
          aria-label="Pages and the links between them"
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="mt-4 w-full rounded-xl border"
        >
          {shown.edges.map((e) => {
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
                strokeWidth={Math.min(3, e.weight)}
              />
            )
          })}
          {shown.nodes.map((n) => {
            const p = at(n.id)
            if (!p) return null
            const hit = matches(n)
            const open = () => router.push(pageLink(n.id))
            return (
              <g
                key={n.id}
                role="link"
                tabIndex={0}
                aria-label={`${n.title || 'Untitled'}, ${n.degree} links`}
                className="cursor-pointer focus:outline-none [&:focus-visible_circle]:stroke-[3]"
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
                  r={Math.min(16, 6 + n.degree * 1.5)}
                  fill="currentColor"
                  stroke="currentColor"
                  opacity={n.degree === 0 ? 0.5 : 0.8}
                />
                <text
                  x={p.x}
                  y={p.y + Math.min(16, 6 + n.degree * 1.5) + 11}
                  fontSize="10"
                  textAnchor="middle"
                  fill="currentColor"
                  unicodeBidi="plaintext"
                >
                  {(n.title || 'Untitled').length > 18
                    ? `${(n.title || 'Untitled').slice(0, 17)}…`
                    : n.title || 'Untitled'}
                </text>
              </g>
            )
          })}
        </svg>
      )}
    </main>
  )
}

export default NoteGraphView
