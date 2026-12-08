'use client'

/**
 * DeckHistorySheet: what changed in this deck, in the deck's own words (spec 10.52 CHS-001..003).
 *
 * One line per change, newest first, each with its date and the count it touched. The actor appears
 * only where the workspace has more than one member: a solo learner is never reported back to
 * themselves. The footer names the retention period, because a history that silently truncates is a
 * history that lies. Paging is by the cursor the route hands back; there is no endless page.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, Sheet } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { storedSummaryKind } from '@learning-hub/core/decks/change-log'
import './decks-lane-catalogs'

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

export interface DeckHistoryListProps {
  lines: DeckHistoryLine[]
  /** The retention line, in the reader's words. */
  footer: string
  loading?: boolean
  error?: string | null
  /** True when older lines remain behind the cursor. */
  hasMore?: boolean
  onLoadMore?: () => void
  labels: {
    empty: string
    loadMore: string
    actor: (actor: string) => string
    /**
     * A line for a row whose stored summary is a catalog key rather than a sentence, or null when
     * the row already holds its words (#3332). The kind and the count are stored; the facts that
     * filled the template (`source`, `target`, `from`, `to`) are not, so the line says what kind of
     * change it was and, where the row recorded a number, how many cards it touched.
     */
    recorded: (kind: string, summary: string, count: number) => string | null
  }
}

/**
 * The list itself, presentational: the sheet owns fetching, this owns what a line looks like.
 * A line is the plain sentence, then the date, then the actor where there is one to name.
 */
export function DeckHistoryList({
  lines,
  footer,
  loading = false,
  error = null,
  hasMore = false,
  onLoadMore,
  labels,
}: DeckHistoryListProps) {
  return (
    <div className="flex flex-col gap-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {!error && lines.length === 0 && !loading ? (
        <p className="text-sm text-neutral-700 dark:text-neutral-300">{labels.empty}</p>
      ) : null}
      <ol className="flex flex-col gap-3">
        {lines.map((line) => (
          <li
            key={line.id}
            className="flex flex-col gap-0.5 border-b border-neutral-200 pb-3 dark:border-(--hub-border)"
          >
            <span className="text-sm text-neutral-900 dark:text-neutral-100">
              {labels.recorded(line.kind, line.summary, line.count) ?? line.summary}
            </span>
            <span className="text-xs text-neutral-600 dark:text-neutral-400">
              {line.date}
              {line.actor ? ` · ${labels.actor(line.actor)}` : null}
            </span>
          </li>
        ))}
      </ol>
      {footer ? <p className="text-xs text-neutral-600 dark:text-neutral-400">{footer}</p> : null}
      {hasMore && onLoadMore ? (
        <Button variant="ghost" onClick={onLoadMore} disabled={loading}>
          {labels.loadMore}
        </Button>
      ) : null}
    </div>
  )
}

export interface DeckHistorySheetProps {
  open: boolean
  deckId: number | null
  deckName?: string
  onClose: () => void
}

export function DeckHistorySheet({ open, deckId, deckName, onClose }: DeckHistorySheetProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir, locale: resolved } = useAppTranslator(locale)
  // A row written before this log carried its own words has the key where the sentence should be,
  // and the facts it interpolated were never stored (#3332): `deck_change_log` keeps kind, summary,
  // count, actor and date, and no from/to/source/target. So the row is rebuilt from its kind, which
  // is honest about what was lost, instead of printing `l11b.history.rename` on someone's screen.
  const recordedLine = (kind: string, summary: string, count: number): string | null => {
    if (storedSummaryKind(summary) === null) return null
    // A repaired row uses its count only when the row recorded one above zero. `changeLine` defaults
    // the count to 0 when a writer supplied none, so a 0 in an old row can mean "not recorded"
    // rather than "none", and Arabic's zero category turns that into a flat claim that nothing was
    // imported. A wrong nothing-happened on someone's history is worse than the vague line, so a 0
    // keeps the kind-only sentence below.
    if (count > 0) {
      switch (kind) {
        case 'import':
          return t('l11b.history.recordedCount.import', { n: count })
        case 'source-update':
          return t('l11b.history.recordedCount.source-update', { n: count })
        case 'move-in':
          return t('l11b.history.recordedCount.move-in', { n: count })
        case 'move-out':
          return t('l11b.history.recordedCount.move-out', { n: count })
        case 'copy':
          return t('l11b.history.recordedCount.copy', { n: count })
        case 'reset':
          return t('l11b.history.recordedCount.reset', { n: count })
        case 'bulk-edit':
          return t('l11b.history.recordedCount.bulk-edit', { n: count })
        default:
          break
      }
    }
    switch (kind) {
      case 'import':
        return t('l11b.history.recorded.import')
      case 'source-update':
        return t('l11b.history.recorded.source-update')
      case 'move-in':
        return t('l11b.history.recorded.move-in')
      case 'move-out':
        return t('l11b.history.recorded.move-out')
      case 'copy':
        return t('l11b.history.recorded.copy')
      case 'reset':
        return t('l11b.history.recorded.reset')
      case 'bulk-edit':
        return t('l11b.history.recorded.bulk-edit')
      case 'rename':
        return t('l11b.history.recorded.rename')
      case 'settings':
        return t('l11b.history.recorded.settings')
      default:
        return null
    }
  }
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
        const query = `locale=${encodeURIComponent(resolved)}${next ? `&cursor=${encodeURIComponent(next)}` : ''}`
        // The base is a literal so the transport scan can resolve it; only the query is built.
        const path = `/api/decks/${deckId}/history?${query}`
        const page = await apiGet<HistoryPage>(path)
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
      showHandle
    >
      <DeckHistoryList
        lines={lines}
        footer={footer}
        loading={loading}
        error={error}
        hasMore={cursor !== null}
        onLoadMore={() => void load(cursor)}
        labels={{
          empty: t('l11b.history.empty'),
          loadMore: t('l11b.history.loadMore'),
          actor: (actor) => t('l11b.history.actorLabel', { actor }),
          recorded: recordedLine,
        }}
      />
    </Sheet>
  )
}
