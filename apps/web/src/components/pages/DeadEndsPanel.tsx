'use client'
import React, { useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'

const FALLBACK: Record<string, string> = {
  's6aj.deadEnds.title': 'Dead ends',
  's6aj.deadEnds.empty': 'Every page links somewhere.',
  's6aj.deadEnds.failed': 'The dead ends could not be read.',
  's6aj.deadEnds.suggest': 'It already names',
  's6aj.deadEnds.exempt': 'Left out',
  's6aj.deadEnds.reason.stub': 'Too short to count',
  's6aj.deadEnds.reason.trashed': 'In the trash',
  's6aj.deadEnds.reason.unreadable': 'You cannot open it',
}
const t0: Translate = (key) => FALLBACK[key] ?? key

export interface DeadEndSuggestion {
  id: string
  title: string
}
export interface DeadEndRowView {
  id: string
  title: string
  incoming: number
  suggestions: DeadEndSuggestion[]
}
export interface DeadEndExemptView {
  id: string
  title: string
  incoming: number
  reason: 'stub' | 'trashed' | 'unreadable'
}
export interface DeadEndsPayload {
  deadEnds: DeadEndRowView[]
  exempt: DeadEndExemptView[]
}

/** The dead end list as it renders: rows with their suggestions, the exempt group collapsed. */
export function DeadEndsView({
  data,
  onOpen,
  t = t0,
}: {
  data: DeadEndsPayload
  onOpen?: (pageId: string) => void
  t?: Translate
}) {
  return (
    <section
      data-testid="dead-ends-panel"
      aria-label={t('s6aj.deadEnds.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('s6aj.deadEnds.title')}
      </h2>
      {data.deadEnds.length === 0 && (
        <p className="mt-2 text-xs opacity-70">{t('s6aj.deadEnds.empty')}</p>
      )}
      <ul className="mt-2 space-y-2 text-xs">
        {data.deadEnds.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              className="min-h-9 text-start underline"
              onClick={() => onOpen?.(row.id)}
            >
              {row.title || row.id}
            </button>
            <span className="ms-2 opacity-60">
              {t('s6aj.deadEnds.incoming', { count: row.incoming })}
            </span>
            {row.suggestions.length > 0 && (
              <span className="ms-2">
                {t('s6aj.deadEnds.suggest')}:{' '}
                {row.suggestions.map((s, i) => (
                  <React.Fragment key={s.id}>
                    {i > 0 && ', '}
                    <button
                      type="button"
                      className="underline"
                      onClick={() => onOpen?.(s.id)}
                    >
                      {s.title || s.id}
                    </button>
                  </React.Fragment>
                ))}
              </span>
            )}
          </li>
        ))}
      </ul>
      {data.exempt.length > 0 && (
        <details className="mt-3 text-xs">
          <summary className="cursor-pointer opacity-70">
            {t('s6aj.deadEnds.exempt')} ({data.exempt.length})
          </summary>
          <ul className="mt-1 space-y-1">
            {data.exempt.map((row) => (
              <li key={row.id} className="opacity-70">
                {row.title || row.id} — {t(`s6aj.deadEnds.reason.${row.reason}`)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

/** The panel as the app mounts it: one read of the dead ends route. */
export function DeadEndsPanel({
  workspaceId,
  onOpen,
  t = t0,
}: {
  workspaceId: string
  onOpen?: (pageId: string) => void
  t?: Translate
}) {
  const [data, setData] = useState<DeadEndsPayload | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    apiGet<DeadEndsPayload>('/api/pages/dead-ends', { workspaceId })
      .then((res) => live && setData(res))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [workspaceId])
  if (failed)
    return (
      <p data-testid="dead-ends-failed" className="mt-4 text-xs text-danger-text">
        {t('s6aj.deadEnds.failed')}
      </p>
    )
  if (!data) return null
  return <DeadEndsView data={data} onOpen={onOpen} t={t} />
}
