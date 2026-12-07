'use client'

/**
 * RelatedPanel — "related content" via the on-device embeddings index
 * (cosine top-K across every knowledge surface). Shows a calm hint when the
 * index hasn't been built yet; never blocks the host page.
 */
import { formatAppPercent } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import React from 'react'
import { useRouter } from 'next/navigation'
import { Link2 } from 'lucide-react'
import { apiSend } from '@/lib/transport'
// The surface's own lane, so a route that renders this panel carries the words it paints.
import './lane-catalogs/subsets/src-ui--l6-learning-capture'

interface RelatedHit {
  kind: string
  refId: number
  title: string
  href: string
  score: number
}

/** The kinds the index can return. The label is a catalog key, not an English noun: these words sit
 * alone on a row of an otherwise translated panel. */
const KIND_KEY: Record<string, string> = {
  note: 'l6.related.kind.note',
  card: 'l6.related.kind.card',
  lesson: 'l6.related.kind.lesson',
  highlight: 'l6.related.kind.highlight',
  journal: 'l6.related.kind.journal',
  source: 'l6.related.kind.source',
  idea: 'l6.related.kind.idea',
  mindmap: 'l6.related.kind.mindmap',
  canvas: 'l6.related.kind.canvas',
  palace: 'l6.related.kind.palace',
  goal: 'l6.related.kind.goal',
  capture: 'l6.related.kind.capture',
}

export function RelatedPanel({
  kind,
  refId,
  title,
}: {
  kind: string
  refId: number
  title?: string
}) {
  const router = useRouter()
  const { t } = useAppTranslator()
  const [hits, setHits] = React.useState<RelatedHit[] | null>(null)
  const [notFound, setNotFound] = React.useState(false)
  // A read that never answered is not the same fact as an index that has not seen this item, and the
  // panel used to render both as the second one: advice to go and build an index that may already be
  // built (#5053). The two states are kept apart so the sentence matches what happened.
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
        <Link2 className="h-3 w-3" /> {title ?? t('l6.related.title')}
      </div>
      {hits === null && !notFound && !failed && <div className="text-xs text-faint">…</div>}
      {/* A request that never answered. It reuses the lane's "the search did not finish"
          sentence rather than adding a key: the panel's words live in `l6-learning-capture`, and a
          new key would need its Arabic value in the same change. */}
      {failed && <p className="text-xs text-faint leading-relaxed">{t('l6.reader.search.error')}</p>}
      {notFound && (
        <p className="text-xs text-faint leading-relaxed">{t('l6.related.notFound')}</p>
      )}
      {hits !== null && hits.length === 0 && (
        <p className="text-xs text-faint">{t('l6.related.empty')}</p>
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
                  {kindLabel(h.kind, t)} · <bdi dir="ltr">{formatAppPercent(h.score)}</bdi>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * The kind's word from the catalog, one literal call per kind, and the raw kind when the catalog has
 * no line for it. Literal calls because the subset generator cannot see a key that arrives through
 * a lookup: it dropped every one of these and the panel painted the dotted key.
 */
function kindLine(kind: string, t: (key: string) => string): string | undefined {
  switch (kind) {
    case 'note':
      return t('l6.related.kind.note')
    case 'card':
      return t('l6.related.kind.card')
    case 'lesson':
      return t('l6.related.kind.lesson')
    case 'highlight':
      return t('l6.related.kind.highlight')
    case 'journal':
      return t('l6.related.kind.journal')
    case 'source':
      return t('l6.related.kind.source')
    case 'idea':
      return t('l6.related.kind.idea')
    case 'mindmap':
      return t('l6.related.kind.mindmap')
    case 'canvas':
      return t('l6.related.kind.canvas')
    case 'palace':
      return t('l6.related.kind.palace')
    case 'goal':
      return t('l6.related.kind.goal')
    case 'capture':
      return t('l6.related.kind.capture')
    default:
      return undefined
  }
}

function kindLabel(kind: string, t: (key: string) => string): string {
  const line = kindLine(kind, t)
  if (line === undefined) return kind
  return line === KIND_KEY[kind] ? kind : line
}
