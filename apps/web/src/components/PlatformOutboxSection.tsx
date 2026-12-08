'use client'

/**
 * The outbox block of Settings > Platform runtime, loaded on its own.
 *
 * It is a separate chunk on purpose: it reaches the offline queue and the transport, and those are
 * a large graph the rest of the settings page does not need. `next/dynamic` in the panel keeps that
 * graph out of the route's eager reach, which is what the route-bytes gate measures.
 */
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '@/ui/Feedback'
import { Button } from '@/ui/Button'
import { apiGet, apiSend } from '@/lib/transport'
import { usePendingWrites } from '@/lib/offline-writes'
import { useStoredSetting } from '@/lib/settings-store'
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'

interface OutboxRow {
  id: string
  kind: string
  state: 'pending' | 'failed'
  age: string
  ageLabel: { key: string; params: Record<string, number> }
  reason: string | null
  stale: boolean
  retryable: boolean
}

interface OutboxView {
  counts: { pending: number; failed: number }
  label: { key: string; params: { count: number } }
  rows: OutboxRow[]
  staleIds: string[]
  canDrain: boolean
  summary: { text: string } | null
  progress: string
}

function useOnline(): boolean {
  const [online, setOnline] = useState(true)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

export function PlatformOutboxSection() {
  const { t } = useAppTranslator()
  const online = useOnline()
  // The reader's own numerals, sent on both reads: the server writes the drain lines with a
  // translator, and without this the mount read answered in Latin digits whatever the reader chose
  // (#5186 follow-up).
  const numerals = useStoredSetting<string>('language.numerals') ?? ''
  const { entries, flush } = usePendingWrites()
  const [view, setView] = useState<OutboxView | null>(null)
  const [viewError, setViewError] = useState<{ cause: unknown } | null>(null)
  const [sending, setSending] = useState(false)

  const loadView = useCallback(async () => {
    try {
      // Nothing queued is the usual state of this screen and it needs no rows from the browser, so
      // it is a GET. A queue with rows still posts them, because the server cannot see them (#5186).
      const connection = online ? 'online' : 'offline'
      const result =
        entries.length === 0
          ? await apiGet<{ ok: boolean; view: OutboxView }>(
              `/api/platform/runtime?action=outbox&connection=${connection}&numerals=${encodeURIComponent(numerals)}`,
            )
          : await apiSend<{ ok: boolean; view: OutboxView }>('/api/platform/runtime', 'POST', {
              action: 'outbox',
              queue: entries,
              connection,
              nowMs: Date.now(),
              numerals,
            })
      setView(result.view)
      setViewError(null)
    } catch (error) {
      setView(null)
      setViewError({ cause: error })
    }
  }, [entries, online, numerals])

  useEffect(() => {
    void loadView()
  }, [loadView])

  const sendNow = useCallback(async () => {
    setSending(true)
    try {
      await flush()
      await loadView()
    } finally {
      setSending(false)
    }
  }, [flush, loadView])

  return (
    <article className="panel-inset p-4">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{t('platform.outbox.title')}</h3>
          <p className="mt-1 text-xs text-tertiary">
            {view
              ? view.staleIds.length > 0
                ? t('platform.outbox.countsStale', {
                    pending: view.counts.pending,
                    failed: view.counts.failed,
                    stale: view.staleIds.length,
                  })
                : t('platform.outbox.counts', {
                    pending: view.counts.pending,
                    failed: view.counts.failed,
                  })
              : t('platform.outbox.reading')}
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => void sendNow()}
          disabled={sending || !view?.canDrain}
          aria-label={t('platform.outbox.sendLabel')}
        >
          {sending ? t('platform.outbox.sending') : t('platform.outbox.send')}
        </Button>
      </header>

      {viewError ? (
        <LoadFailure
          error={viewError.cause}
          what="failure.what.this"
          onRetry={() => void loadView()}
        />
      ) : null}

      {view && view.rows.length === 0 ? (
        <p className="text-sm text-tertiary">{t('platform.outbox.empty')}</p>
      ) : null}

      {view && view.rows.length > 0 ? (
        <ul className="space-y-2">
          {view.rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-2 border-t border-(--ac-soft) pt-2 first:border-0 first:pt-0"
            >
              <div>
                <p className="text-sm">{row.kind}</p>
                <p className="text-xs text-tertiary">
                  {row.age}
                  {row.reason ? ` · ${t('platform.outbox.refused', { reason: row.reason })}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {row.stale ? (
                  <Badge tone="neutral">{t('platform.outbox.stale')}</Badge>
                ) : null}
                <Badge tone={row.state === 'failed' ? 'danger' : 'neutral'}>
                  {row.state === 'failed'
                    ? t('platform.outbox.state.failed')
                    : t('platform.outbox.state.pending')}
                </Badge>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {view?.summary ? <p className="mt-3 text-xs text-tertiary">{view.summary.text}</p> : null}
    </article>
  )
}
