'use client'

import { useCallback, useState } from 'react'
import { SectionHeader } from '@/components/ui/section-header'
import {
  clearDropped,
  clearQueue,
  loadDropped,
  loadQueue,
  queueAge,
  removeWrite,
} from '@/lib/offline-queue'
import type { DroppedWrite } from '@/lib/offline-queue'
import { flushQueuedWrites, sendQueuedWrite, usePendingWrites } from '@/lib/offline-writes'
import { scrubPath } from '@/lib/request-timing'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeFailureText } from '@/lib/write-failure'
import '../settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

/**
 * Settings section for work that has not reached the server yet.
 *
 * The point is that the queue is not a hidden buffer: the user can see what is waiting,
 * send it now, or throw it away. A queue nobody can inspect is indistinguishable from
 * work that vanished.
 *
 * Every sentence here is a key in the settings lane catalogs (s39-settings-states, en and ar),
 * so the section reads in the member's language. The queue entries keep their stored labels;
 * a known label is translated, and any other label or request path is shown as stored.
 */

/** Labels the app writes into the queue, mapped to their message keys. */
const LABEL_KEYS: Record<string, string> = {
  'focus session': 's39.offq.label.focusSession',
}

export function OfflineQueueSection() {
  const { t } = useAppTranslator()
  const { entries } = usePendingWrites()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const describe = (entry: { label?: string; method: string; path: string }): string => {
    // The queue needs the real path to replay it; the list does not need to show ids.
    if (entry.label !== undefined && LABEL_KEYS[entry.label]) return t(LABEL_KEYS[entry.label]!)
    return entry.label ?? `${entry.method} ${scrubPath(entry.path)}`
  }

  const describeAgo = (createdAt: number, now: number): string => {
    const age = queueAge(createdAt, now)
    if (age.unit === 'now') return t('s39.offq.age.now')
    if (age.unit === 'min') return t('s39.offq.age.min', { count: age.count })
    if (age.unit === 'hour') return t('s39.offq.age.hour', { count: age.count })
    return t('s39.offq.age.day', { count: age.count })
  }

  const sendAll = useCallback(async () => {
    setBusy(true)
    setNote(null)
    try {
      const result = await flushQueuedWrites()
      const parts: string[] = []
      if (result.sent > 0) parts.push(t('s39.offq.part.sent', { count: result.sent }))
      if (result.rejected.length > 0) {
        parts.push(t('s39.offq.part.refused', { count: result.rejected.length }))
      }
      if (result.expired.length > 0) {
        parts.push(t('s39.offq.part.expired', { count: result.expired.length }))
      }
      if (result.remaining > 0) parts.push(t('s39.offq.part.waiting', { count: result.remaining }))
      setNote(parts.length > 0 ? parts.join(t('s39.offq.part.join')) : t('s39.offq.none'))
    } catch (err) {
      setNote(t('s39.offq.couldNot', { reason: writeFailureText(err, 'failure.what.change') }))
    } finally {
      setBusy(false)
    }
  }, [t])

  const sendOne = useCallback(
    async (id: string) => {
      setBusy(true)
      setNote(null)
      try {
        const outcome = await sendQueuedWrite(id)
        setNote(
          outcome === 'sent'
            ? t('s39.offq.sentOne')
            : outcome === 'rejected'
              ? t('s39.offq.refusedOne')
              : t('s39.offq.noAnswerOne'),
        )
      } finally {
        setBusy(false)
      }
    },
    [t],
  )

  const discardOne = (id: string) => {
    removeWrite(id)
    setNote(t('s39.offq.discardedOne'))
  }

  const discardAll = () => {
    clearQueue()
    setNote(t('s39.offq.discardedAll'))
  }

  const now = Date.now()
  const shown = entries.length > 0 ? entries : loadQueue()
  // The queue's own report of what it had to drop. Read here rather than subscribed: the section
  // re-renders on every queue change, and a drop is one of those (#5036).
  const dropped = loadDropped()

  const droppedReason = (reason: DroppedWrite['reason']): string =>
    reason === 'writes'
      ? t('s39.offq.dropped.reason.writes')
      : reason === 'bytes'
        ? t('s39.offq.dropped.reason.bytes')
        : t('s39.offq.dropped.reason.expired')

  return (
    <GlassPanel
      as="section"
      id="settings-offline-queue"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('s39.offq.title')} />
      <p className="text-xs text-tertiary">{t('s39.offq.intro')}</p>

      {shown.length === 0 ? (
        <p className="text-sm text-secondary">{t('s39.offq.empty')}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void sendAll()} disabled={busy} className="btn">
              {busy ? t('s39.offq.sending') : t('s39.offq.sendAll', { count: shown.length })}
            </button>
            <button type="button" onClick={discardAll} disabled={busy} className="btn-secondary">
              {t('s39.offq.discardAll')}
            </button>
          </div>

          <ul className="space-y-2">
            {shown.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm"
              >
                <span className="min-w-0 truncate">
                  <span className="font-medium">{describe(entry)}</span>{' '}
                  <span className="text-xs text-tertiary">
                    · {describeAgo(entry.createdAt, now)}
                    {entry.attempts > 0
                      ? ` · ${t('s39.offq.tries', { count: entry.attempts })}`
                      : ''}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void sendOne(entry.id)}
                    disabled={busy}
                    className="text-xs underline underline-offset-2"
                  >
                    {t('s39.offq.sendNow')}
                  </button>
                  <button
                    type="button"
                    onClick={() => discardOne(entry.id)}
                    className="text-xs text-danger-text underline underline-offset-2"
                  >
                    {t('s39.offq.discard')}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {note ? (
        <p role="status" className="text-xs text-secondary">
          {note}
        </p>
      ) : null}

      {dropped.length > 0 ? (
        <div
          data-testid="offline-queue-dropped"
          className="space-y-2 rounded-lg border border-line px-3 py-2"
        >
          <p className="text-sm font-medium">
            {t('s39.offq.dropped.title', { count: dropped.length })}
          </p>
          <p className="text-xs text-tertiary">{t('s39.offq.dropped.intro')}</p>
          <ul className="space-y-1">
            {dropped
              .slice()
              .reverse()
              .map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center gap-x-2 text-xs text-secondary"
                >
                  <span className="min-w-0 truncate font-medium">{describe(entry)}</span>
                  <span className="text-tertiary">· {describeAgo(entry.createdAt, now)}</span>
                  <span className="text-tertiary">· {droppedReason(entry.reason)}</span>
                </li>
              ))}
          </ul>
          <button
            type="button"
            onClick={() => clearDropped()}
            className="text-xs underline underline-offset-2"
          >
            {t('s39.offq.dropped.clear')}
          </button>
        </div>
      ) : null}

      <p className="text-xs text-tertiary">{t('s39.offq.footer')}</p>
    </GlassPanel>
  )
}
