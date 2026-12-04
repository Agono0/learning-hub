'use client'

/**
 * The knowledge graph's edges, read the way the edge model describes them (spec 09).
 *
 * `core/knowledge-graph/edges` says what an edge is, how two edges that describe the same connection
 * collapse into one, and how many of each kind a graph holds. It had no reader: the graph page drew
 * whatever the API returned. This panel reads the same `/api/graph` payload, builds the edges through
 * the model, and shows the counts per kind with a filter, so the number on screen and the edges drawn
 * are the same list.
 *
 * Typed relations (`core/knowledge-graph/link-inverse`: the inverse label, mutual pairs,
 * contradictions, prerequisite cycles) need a payload that carries a relation's type. Neither
 * `/api/graph` nor the relations route exposes one today, so that half is not built here; it is
 * reported instead of approximated.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { apiGet } from '@/lib/transport'
import { Panel, Skeleton } from '@/ui'
import {
  EDGE_FILTER_ALL_KEY,
  EDGE_KINDS,
  countByKind,
  dedupeEdges,
  edgeLabelKey,
  filterByKind,
  isEdgeKind,
  makeEdge,
  type EdgeKind,
  type GraphEdge,
} from '@learning-hub/core/knowledge-graph/edges'
import type { Translate } from '@/components/ink/InkPenSettings'

interface GraphPayload {
  nodes: { id: string; kind: string; label: string }[]
  edges: { source: string | { id: string }; target: string | { id: string }; type: string }[]
}

function idOf(end: string | { id: string }): string {
  return typeof end === 'string' ? end : end.id
}

export function KnowledgeGraphEdges({ t }: { t: Translate }) {
  const [payload, setPayload] = useState<GraphPayload | null>(null)
  const [kind, setKind] = useState<EdgeKind | null>(null)

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const body = await apiGet<GraphPayload>('/api/graph')
        if (alive) setPayload(body)
      } catch {
        if (alive) setPayload({ nodes: [], edges: [] })
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const edges = useMemo<GraphEdge[]>(() => {
    if (payload === null) return []
    const built = payload.edges.map((edge) =>
      makeEdge({
        kind: isEdgeKind(edge.type) ? edge.type : 'link',
        sourceId: idOf(edge.source),
        targetId: idOf(edge.target),
      }),
    )
    return dedupeEdges(built)
  }, [payload])

  const counts = useMemo(() => countByKind(edges), [edges])
  const shown = useMemo(() => filterByKind(edges, kind), [edges, kind])

  return (
    <Panel title={t('graph.edges.title')}>
      {payload === null ? (
        <Skeleton className="h-16 w-full rounded-2xl" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              className={kind === null ? 'font-semibold text-strong' : 'text-secondary'}
              onClick={() => setKind(null)}
            >
              {t(EDGE_FILTER_ALL_KEY)}
            </button>
            {EDGE_KINDS.map((entry) => (
              <button
                key={entry}
                type="button"
                className={kind === entry ? 'font-semibold text-strong' : 'text-secondary'}
                onClick={() => setKind(entry)}
              >
                {t(edgeLabelKey(entry))} ({counts[entry]})
              </button>
            ))}
          </div>
          <p className="text-sm text-secondary" role="status" aria-live="polite">
            {t('graph.edges.count', { count: shown.length })}
          </p>
        </>
      )}
    </Panel>
  )
}
