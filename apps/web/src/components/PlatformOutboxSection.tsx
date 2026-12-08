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
import { useAppTranslator } from '@/lib/use-app-translator'
import { LoadFailure } from '@/ui/LoadFailure'
import '@/ui/lane-catalogs/subsets/src-components--s39-settings-states'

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

/**
 * The word a row paints for its state, resolved at render. A key chosen by a variable is invisible to
 * `gen-surface-catalogs`, which collects the literals of a map whose binding name says KEY
 * (`keyMapKeys` in scripts/gen-surface-catalogs.mjs) - so this map, not a ternary, is what puts both
 * keys in the surface subset.
 */
const STATE_KEY: Record<OutboxRow['state'], string> = {
  pending: 's39.offq.state.pending',
  failed: 's39.offq.state.failed',
}

/**
 * The words a refused row's reason paints (#7902). `reason` is a client code from
 * `lib/capture-outbox-store.ts` - `too_large` and `rejected` from a 413 or another refusal, and
 * `offline_or_server_error` when the send never reached the server - so the sentence around it was
 * localized and the word inside it was the code. Named with KEY for the same reason as STATE_KEY:
 * `gen-surface-catalogs` collects the literals of a map whose binding says KEY, and that is what puts
 * these three in this chunk's subset. An unknown code still shows as itself, so a code added later
 * reads as a code rather than vanishing.
 */
const REASON_KEY: Record<string, string> = {
  too_large: 's39.offq.block.reason.too_large',
  rejected: 's39.offq.block.reason.rejected',
  offline_or_server_error: 's39.offq.block.reason.offline_or_server_error',
}

/** The localized word for a reason code, or the code itself when it has none. */
function reasonWord(t: (key: string) => string, raw: string): string {
  const key = REASON_KEY[raw]
  return key ? t(key) : raw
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
          <h3 className="text-sm font-semibold">{t('s39.offq.block.title')}</h3>
          <p className="mt-1 text-xs text-tertiary">
            {view
              ? [
                  t('s39.offq.block.waiting', { count: view.counts.pending }),
                  t('s39.offq.block.refused', { count: view.counts.failed }),
                  ...(view.staleIds.length > 0
                    ? [t('s39.offq.block.stale', { count: view.staleIds.length })]
                    : []),
                ].join(t('s39.offq.part.join'))
              : t('s39.offq.block.reading')}
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => void sendNow()}
          disabled={sending || !view?.canDrain}
          aria-label={t('s39.offq.sendNow.aria')}
        >
          {sending ? t('s39.offq.sending') : t('s39.offq.sendNow')}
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
        <p className="text-sm text-tertiary">{t('s39.offq.block.empty')}</p>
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
                  {row.reason
                    ? ` · ${t('s39.offq.block.refusedReason', { reason: reasonWord(t, row.reason) })}`
                    : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {row.stale ? (
                  <Badge tone="neutral">{t('s39.offq.block.staleBadge')}</Badge>
                ) : null}
                <Badge tone={row.state === 'failed' ? 'danger' : 'neutral'}>
                  {t(STATE_KEY[row.state])}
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
