'use client'

/**
 * DeckHistorySheet: what changed in this deck, in the deck's own words (spec 10.52 CHS-001..003).
 *
 * One line per change, newest first, each with its date and the count it touched. The actor appears
 * only where the workspace has more than one member: a solo learner is never reported back to
 * themselves. The footer names the retention period, because a history that silently truncates is a
 * history that lies. Paging is by the cursor the route hands back; there is no endless page.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, Sheet } from '@/ui'

export interface DeckHistoryLine {
  id: number
  kind: string
  summary: string
  count: number
  /** Resolved member name, or null for a solo learner's workspace. */
  actor: string | null
  at: string
  date: string
}

interface HistoryPage {
  ok: boolean
  lines: DeckHistoryLine[]
  nextCursor: string | null
  showActor: boolean
  retentionDays: number
  footer: string
}

export interface DeckHistorySheetProps {
  open: boolean
  deckId: number | null
  deckName?: string
  onClose: () => void
}

export function DeckHistorySheet({ open, deckId, deckName, onClose }: DeckHistorySheetProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir, locale: resolved } = useMemo(() => createTranslator(locale), [locale])
  const [lines, setLines] = useState<DeckHistoryLine[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [footer, setFooter] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (next: string | null) => {
      if (!deckId) return
      setLoading(true)
      setError(null)
      try {
        const query = `?locale=${encodeURIComponent(resolved)}${next ? `&cursor=${encodeURIComponent(next)}` : ''}`
        const page = await apiGet<HistoryPage>(`/api/decks/${deckId}/history${query}`)
        setLines((current) => (next ? [...current, ...page.lines] : page.lines))
        setCursor(page.nextCursor)
        setFooter(page.footer)
      } catch {
        setError(t('l11b.history.err'))
      } finally {
        setLoading(false)
      }
    },
    [deckId, resolved, t],
  )

  useEffect(() => {
    if (!open || !deckId) return
    setLines([])
    setCursor(null)
    void load(null)
  }, [open, deckId, load])

  return (
    <Sheet
      open={open}
      onClose={onClose}
      dir={dir}
      title={deckName ? `${t('l11b.history.title')} · ${deckName}` : t('l11b.history.title')}
      footer={
        cursor ? (
          <Button variant="ghost" onClick={() => void load(cursor)} disabled={loading}>
            {t('l11b.history.loadMore')}
          </Button>
        ) : null
      }
    >
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {!error && lines.length === 0 && !loading ? (
        <p className="text-sm text-neutral-600">{t('l11b.history.empty')}</p>
      ) : null}
      <ol className="flex flex-col gap-3">
        {lines.map((line) => (
          <li key={line.id} className="flex flex-col gap-0.5 border-b border-neutral-200 pb-3">
            <span className="text-sm text-neutral-900">{line.summary}</span>
            <span className="text-xs text-neutral-500">
              {line.date}
              {line.actor ? ` · ${t('l11b.history.actorLabel', { actor: line.actor })}` : null}
            </span>
          </li>
        ))}
      </ol>
      {footer ? <p className="mt-3 text-xs text-neutral-500">{footer}</p> : null}
    </Sheet>
  )
}
