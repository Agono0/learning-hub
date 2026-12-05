'use client'

import { useCallback, useState } from 'react'
import { SectionHeader } from '@/components/ui/section-header'
import { clearQueue, describeAge, loadQueue, removeWrite } from '@/lib/offline-queue'
import { flushQueuedWrites, sendQueuedWrite, usePendingWrites } from '@/lib/offline-writes'
import { scrubPath } from '@/lib/request-timing'
import { writeFailureText } from '@/lib/write-failure'

/**
 * Settings section for work that has not reached the server yet.
 *
 * The point is that the queue is not a hidden buffer: the user can see what is waiting,
 * send it now, or throw it away. A queue nobody can inspect is indistinguishable from
 * work that vanished.
 *
 * Copy is English-only for now; this section has no translated strings yet and I would
 * rather ship plain text than half a locale.
 */
function describe(entry: { label?: string; method: string; path: string }): string {
  // The queue needs the real path to replay it; the list does not need to show ids.
  const action = entry.label ?? `${entry.method} ${scrubPath(entry.path)}`
  return action
}

export function OfflineQueueSection() {
  const { entries } = usePendingWrites()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const sendAll = useCallback(async () => {
    setBusy(true)
    setNote(null)
    try {
      const result = await flushQueuedWrites()
      const parts: string[] = []
      if (result.sent > 0) parts.push(`${result.sent} sent`)
      if (result.rejected.length > 0) {
        parts.push(`${result.rejected.length} refused by the server and dropped`)
      }
      if (result.expired.length > 0)
        parts.push(`${result.expired.length} too old to send and dropped`)
      if (result.remaining > 0) parts.push(`${result.remaining} still waiting`)
      setNote(parts.length > 0 ? parts.join(', ') : 'Nothing was waiting.')
    } catch (err) {
      setNote(`Could not send: ${writeFailureText(err, 'failure.what.change')}`)
    } finally {
      setBusy(false)
    }
  }, [])

  const sendOne = useCallback(async (id: string) => {
    setBusy(true)
    setNote(null)
    try {
      const outcome = await sendQueuedWrite(id)
      setNote(
        outcome === 'sent'
          ? 'Sent that change.'
          : outcome === 'rejected'
            ? 'The server refused that change, so it was dropped.'
            : 'Still no answer from the server. It is still waiting.',
      )
    } finally {
      setBusy(false)
    }
  }, [])

  const discardOne = (id: string) => {
    removeWrite(id)
    setNote('Discarded one waiting change.')
  }

  const discardAll = () => {
    clearQueue()
    setNote('Discarded every waiting change. Nothing was sent.')
  }

  const now = Date.now()
  const shown = entries.length > 0 ? entries : loadQueue()

  return (
    <section id="settings-offline-queue" className="panel scroll-mt-32 space-y-4 md:scroll-mt-24">
      <SectionHeader title="Waiting to be sent" />
      <p className="text-xs text-tertiary">
        Changes made while the server could not be reached are kept here and sent in the order you
        made them. Nothing on this list has reached the server yet.
      </p>

      {shown.length === 0 ? (
        <p className="text-sm text-secondary">Nothing is waiting.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void sendAll()} disabled={busy} className="btn">
              {busy ? 'Sending…' : `Send ${shown.length} now`}
            </button>
            <button type="button" onClick={discardAll} disabled={busy} className="btn-secondary">
              Discard all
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
                    · {describeAge(entry.createdAt, now)}
                    {entry.attempts > 0
                      ? ` · ${entry.attempts} ${entry.attempts === 1 ? 'try' : 'tries'}`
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
                    Send now
                  </button>
                  <button
                    type="button"
                    onClick={() => discardOne(entry.id)}
                    className="text-xs text-danger-text underline underline-offset-2"
                  >
                    Discard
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

      <p className="text-xs text-tertiary">
        A change the server refuses is dropped rather than retried forever, and a change older than
        seven days is dropped unsent.
      </p>
    </section>
  )
}
