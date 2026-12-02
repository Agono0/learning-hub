'use client'
import React, { useEffect, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import { commandBus } from '@/lib/command-bus'

/** Enter and Space open a graph node, as on any button (spec 70 OLG-005 baseline). */
export function isGraphActivationKey(key: string): boolean {
  return key === 'Enter' || key === ' ' || key === 'Spacebar'
}

interface OutgoingLink {
  sourceBlockId: string
  occurrence: number
  rawTarget: string
  kind: 'page' | 'block'
  embed: boolean
  targetHeading: string | null
  targetPageId: string | null
  targetTitle: string | null
  resolved: boolean
}
interface Mention {
  pageId: string
  blockId: string
  pageTitle: string
  snippet: string
  match: string
  index: number
}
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
interface LocalGraph {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

const SIZE = 240

/** Place the centre in the middle and the neighbours evenly on rings: stable, no physics, no dependency. */
export function layoutLocalGraph(graph: LocalGraph, centerId: string) {
  const others = graph.nodes.filter((n) => n.id !== centerId)
  const out = new Map<string, { x: number; y: number }>()
  out.set(centerId, { x: SIZE / 2, y: SIZE / 2 })
  others.forEach((n, i) => {
    const ring = i < 8 ? 0 : 1
    const inRing = ring === 0 ? Math.min(8, others.length) : others.length - 8
    const index = ring === 0 ? i : i - 8
    const angle = (2 * Math.PI * index) / Math.max(1, inRing) - Math.PI / 2
    const r = ring === 0 ? 70 : 108
    out.set(n.id, { x: SIZE / 2 + r * Math.cos(angle), y: SIZE / 2 + r * Math.sin(angle) })
  })
  return out
}

export function LinksPanel({
  workspaceId,
  pageId,
  onOpen,
}: {
  workspaceId: string
  pageId: string
  onOpen: (id: string) => void
}) {
  const [links, setLinks] = useState<OutgoingLink[]>([])
  const [mentions, setMentions] = useState<Mention[]>([])
  const [graph, setGraph] = useState<LocalGraph>({ nodes: [], edges: [] })
  const [depth, setDepth] = useState(1)
  const [failed, setFailed] = useState(false)
  const [outgoingHidden, setOutgoingHidden] = useState(false)
  const [reload, setReload] = useState(0)
  const [linkError, setLinkError] = useState<string | null>(null)

  // notes.outgoing-links.toggle folds the list; notes.graph.local scrolls to the local graph.
  useEffect(() => {
    const offs = [
      commandBus.register('notes.outgoing-links.toggle', () => setOutgoingHidden((h) => !h)),
      commandBus.register('notes.graph.local', () => {
        const el = document.querySelector<HTMLElement>('[data-testid="local-graph"]')
        if (!el) return false
        el.scrollIntoView({ block: 'center' })
        el.querySelector<HTMLElement>('select')?.focus()
      }),
    ]
    return () => offs.forEach((off) => off())
  }, [])

  // "Link it": the mention becomes a link in its own page, then both lists reload.
  const linkIt = async (m: Mention) => {
    setLinkError(null)
    try {
      await pagesRequest(`pages/${pageId}/mentions`, workspaceId, 'POST', {
        blockId: m.blockId,
        index: m.index,
        match: m.match,
      })
      setReload((n) => n + 1)
    } catch {
      setLinkError('That text could not be linked. It may have changed or the page is locked.')
      setReload((n) => n + 1)
    }
  }

  // "Create page" on an unresolved link: a page with the link's title makes the link resolve, so
  // the same transaction that creates it rebuilds the workspace link index and the panel reloads.
  const createPage = async (rawTarget: string) => {
    setLinkError(null)
    const title = rawTarget.split('#')[0].trim()
    if (!title) return
    try {
      const { page } = await pagesRequest<{ page: { id: string } }>('pages', workspaceId, 'POST', {
        title,
      })
      setReload((n) => n + 1)
      onOpen(page.id)
    } catch {
      setLinkError('That page could not be created. A page with that title may already exist.')
      setReload((n) => n + 1)
    }
  }

  useEffect(() => {
    let live = true
    setFailed(false)
    Promise.all([
      pagesRequest<{ links: OutgoingLink[] }>(`pages/${pageId}/links`, workspaceId),
      pagesRequest<{ mentions: Mention[] }>(`pages/${pageId}/mentions`, workspaceId),
    ])
      .then(([l, m]) => {
        if (!live) return
        setLinks(l.links)
        setMentions(m.mentions)
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [workspaceId, pageId, reload])

  useEffect(() => {
    let live = true
    pagesRequest<LocalGraph>(`pages/${pageId}/graph?depth=${depth}`, workspaceId)
      .then((g) => live && setGraph(g))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [workspaceId, pageId, depth, reload])

  const positions = layoutLocalGraph(graph, pageId)
  return (
    <div className="mt-6 space-y-6 border-t pt-4" data-testid="links-panel">
      {failed && <p className="text-sm text-rose-600">Links could not be loaded.</p>}
      {linkError && (
        <p role="alert" className="text-sm text-rose-600">
          {linkError}
        </p>
      )}
      <section aria-labelledby="outgoing-links" data-testid="outgoing-links">
        <h2 id="outgoing-links" className="font-medium">
          <button
            className="min-h-11 text-start"
            aria-expanded={!outgoingHidden}
            onClick={() => setOutgoingHidden((h) => !h)}
          >
            Outgoing links ({links.length})
          </button>
        </h2>
        {outgoingHidden ? null : links.length ? (
          <ul className="mt-2 space-y-1 text-sm">
            {links.map((l) => (
              <li key={`${l.sourceBlockId}-${l.occurrence}`} dir="auto">
                {l.embed ? 'Embed: ' : ''}
                {l.resolved && l.targetPageId ? (
                  <button
                    className="min-h-11 text-start underline"
                    onClick={() => onOpen(l.targetPageId!)}
                  >
                    {l.targetTitle || 'Untitled'}
                    {l.targetHeading ? ` # ${l.targetHeading}` : ''}
                  </button>
                ) : (
                  <>
                    <span className="opacity-70">
                      {l.rawTarget || 'This page'}
                      {l.targetHeading ? ` # ${l.targetHeading}` : ''} (not found)
                    </span>
                    {l.kind === 'page' ? (
                      <button
                        className="ms-2 min-h-11 rounded border px-3"
                        aria-label={`Create page ${l.rawTarget || 'This page'}`}
                        onClick={() => void createPage(l.rawTarget)}
                      >
                        Create page
                      </button>
                    ) : null}
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm opacity-60">This page links nowhere yet.</p>
        )}
      </section>
      <section aria-labelledby="unlinked-mentions" data-testid="unlinked-mentions">
        <h2 id="unlinked-mentions" className="font-medium">
          Unlinked mentions
        </h2>
        {mentions.length ? (
          <ul className="mt-2 space-y-2 text-sm">
            {mentions.map((m) => (
              <li key={`${m.blockId}-${m.match}`} dir="auto">
                <button className="min-h-11 text-start underline" onClick={() => onOpen(m.pageId)}>
                  {m.pageTitle || 'Untitled'}
                </button>
                <p className="opacity-70">{m.snippet}</p>
                <button
                  className="min-h-11 rounded border px-3"
                  aria-label={`Link "${m.match}" in ${m.pageTitle || 'Untitled'}`}
                  onClick={() => void linkIt(m)}
                >
                  Link it
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm opacity-60">No other page names this one without linking.</p>
        )}
      </section>
      <section aria-labelledby="local-graph" data-testid="local-graph">
        <div className="flex items-center justify-between">
          <h2 id="local-graph" className="font-medium">
            Local graph
          </h2>
          <label className="text-sm">
            Depth{' '}
            <select
              className="min-h-11 rounded border px-2"
              value={depth}
              onChange={(e) => setDepth(Number(e.target.value))}
            >
              {[1, 2, 3].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>
        {graph.nodes.length > 1 ? (
          <svg
            role="group"
            aria-label="Pages linked to this page"
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="mt-2 w-full max-w-xs"
          >
            {graph.edges.map((e) => {
              const a = positions.get(e.from),
                b = positions.get(e.to)
              return a && b ? (
                <line
                  key={`${e.from}-${e.to}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="currentColor"
                  opacity={0.3}
                />
              ) : null
            })}
            {graph.nodes.map((n) => {
              const p = positions.get(n.id)
              if (!p) return null
              return (
                <g
                  key={n.id}
                  {...(n.id === pageId
                    ? {}
                    : {
                        role: 'button',
                        tabIndex: 0,
                        'aria-label': n.title || 'Untitled',
                        onKeyDown: (e: React.KeyboardEvent) => {
                          if (isGraphActivationKey(e.key)) {
                            e.preventDefault()
                            onOpen(n.id)
                          }
                        },
                      })}
                  onClick={() => n.id !== pageId && onOpen(n.id)}
                  className="cursor-pointer focus-visible:outline focus-visible:outline-2"
                >
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={n.id === pageId ? 9 : 6}
                    fill="currentColor"
                    opacity={n.id === pageId ? 1 : 0.6}
                  />
                  <text
                    x={p.x}
                    y={p.y + 18}
                    fontSize="8"
                    textAnchor="middle"
                    fill="currentColor"
                    style={{ unicodeBidi: 'plaintext' }}
                  >
                    {n.title.length > 14 ? `${n.title.slice(0, 13)}…` : n.title}
                  </text>
                </g>
              )
            })}
          </svg>
        ) : (
          <p className="mt-2 text-sm opacity-60">No linked pages to draw.</p>
        )}
      </section>
    </div>
  )
}
