'use client'

/**
 * RelatedPanel — "related content" via the on-device embeddings index
 * (cosine top-K across every knowledge surface). Shows a calm hint when the
 * index hasn't been built yet; never blocks the host page.
 */
import { formatAppPercent } from '@/lib/format'
import React from 'react'
import { useRouter } from 'next/navigation'
import { Link2 } from 'lucide-react'
import { apiSend } from '@/lib/transport'

interface RelatedHit {
  kind: string
  refId: number
  title: string
  href: string
  score: number
}

const KIND_LABEL: Record<string, string> = {
  note: 'Note',
  card: 'Card',
  lesson: 'Lesson',
  highlight: 'Highlight',
  journal: 'Journal',
  source: 'Reading',
  idea: 'Idea',
  mindmap: 'Mind map',
  canvas: 'Canvas',
  palace: 'Palace',
  goal: 'Goal',
  capture: 'Capture',
}

export function RelatedPanel({
  kind,
  refId,
  title = 'Related',
}: {
  kind: string
  refId: number
  title?: string
}) {
  const router = useRouter()
  const [hits, setHits] = React.useState<RelatedHit[] | null>(null)
  const [notFound, setNotFound] = React.useState(false)
  // A request that never answered is not the same answer as an index that has not seen this item.
  // Both used to set `notFound`, so a dead connection told the person to go and build an index.
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    setHits(null)
    setNotFound(false)
    setFailed(false)
    apiSend<{ ok: boolean; found: boolean; hits: RelatedHit[] }>('/api/embeddings/index', 'POST', {
      action: 'related',
      kind,
      refId,
    })
      .then((res) => {
        if (cancelled) return
        if (!res.found) setNotFound(true)
        else setHits(res.hits)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [kind, refId])

  return (
    <div>
      <div className="label mb-2 flex items-center gap-1.5">
        <Link2 className="h-3 w-3" /> {title}
      </div>
      {hits === null && !notFound && !failed && <div className="text-xs text-faint">…</div>}
      {failed && (
        <p className="text-xs text-faint leading-relaxed" role="status">
          Related items could not be loaded. This is a connection problem, not an empty index.
        </p>
      )}
      {notFound && (
        <p className="text-xs text-faint leading-relaxed">
          Semantic index hasn&apos;t seen this item yet. Build it in Settings → Semantic search
          index.
        </p>
      )}
      {hits !== null && hits.length === 0 && (
        <p className="text-xs text-faint">No close neighbours yet.</p>
      )}
      {hits !== null && hits.length > 0 && (
        <ul className="space-y-1.5">
          {hits.map((h) => (
            <li key={`${h.kind}:${h.refId}`}>
              <button
                onClick={() => router.push(h.href)}
                className="block w-full rounded-lg px-2 py-1.5 text-start text-xs transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
              >
                <span className="block truncate font-medium">{h.title}</span>
                <span className="text-10 uppercase tracking-wide text-faint">
                  {KIND_LABEL[h.kind] ?? h.kind} · <bdi dir="ltr">{formatAppPercent(h.score)}</bdi>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
