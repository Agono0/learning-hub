'use client'

/**
 * The owner's abuse panel (FRS-005 rule 7 and 8): refused-submission counts
 * by kind (counts only, never who), a burst preview then an explicit
 * archive (nothing is deleted), the recent owner actions, and today's upload
 * storage against the daily cap (FFM-006 rule 10, builder only).
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { apiGet, apiSend } from '@/lib/transport'
import { abuseTotals, storageLine } from '@/lib/form-owner'
import { Button, Callout } from '@/ui'
import { writeFailureText } from '@/lib/write-failure'
import { loadFailureText } from '@/lib/load-failure'

interface AbuseData {
  counts: { kind: string; day: string; count: number }[]
  log: { id: string; actor: string; action: string; createdAt: string }[]
  storage: { enabled: boolean; usedBytes: number; capBytes: number }
}

export function FormAbusePanel({ formId, ownerId }: { formId: string; ownerId: string }) {
  const [data, setData] = useState<AbuseData | null>(null)
  const [bursts, setBursts] = useState<{ sampleId: string; count: number }[]>([])
  const [preview, setPreview] = useState<{ sampleId: string; count: number } | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([
        apiGet<AbuseData>(`/api/forms/${formId}/abuse`),
        apiGet<{ suggestions: { sampleId: string; count: number }[] }>(
          `/api/forms/${formId}/purge-burst`,
        ),
      ])
      setData(a)
      setBursts(b.suggestions)
      setError('')
    } catch (e) {
      setError(loadFailureText(e, 'failure.what.this'))
    }
  }, [formId])
  useEffect(() => {
    void load()
  }, [load])

  /** The window is the last 24 hours: a burst is a recent flood. */
  const windowNow = () => ({
    since: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    until: new Date().toISOString(),
  })

  async function previewBurst(sampleId: string) {
    setBusy(true)
    try {
      const r = await apiSend<{ count: number }>(`/api/forms/${formId}/purge-burst`, 'POST', {
        actorId: ownerId,
        sampleId,
        ...windowNow(),
        confirm: false,
      })
      setPreview({ sampleId, count: r.count })
      setMessage('')
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  async function archiveBurst() {
    if (!preview) return
    setBusy(true)
    try {
      const r = await apiSend<{ archived: number }>(`/api/forms/${formId}/purge-burst`, 'POST', {
        actorId: ownerId,
        sampleId: preview.sampleId,
        ...windowNow(),
        confirm: true,
      })
      setMessage(`Archived ${r.archived} responses. Nothing was deleted.`)
      setPreview(null)
      await load()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  if (!data) return error ? <Callout tone="danger">{error}</Callout> : <p role="status">Loading</p>
  const totals = abuseTotals(data.counts)
  const pct = data.storage.capBytes
    ? Math.min(100, (data.storage.usedBytes / data.storage.capBytes) * 100)
    : 0
  return (
    <section aria-labelledby="fa-title" className="space-y-4">
      <h2 id="fa-title" className="text-lg font-semibold">
        Abuse and storage
      </h2>
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {message ? <Callout tone="success">{message}</Callout> : null}

      <div className="panel space-y-2">
        <h3 className="font-semibold">Refused submissions</h3>
        {totals.length === 0 ? (
          <p>Nothing refused so far.</p>
        ) : (
          <ul className="space-y-1">
            {totals.map((t) => (
              <li key={t.kind} className="flex justify-between gap-2">
                <span>{t.label}</span>
                <strong>{t.count}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="panel space-y-2">
        <h3 className="font-semibold">Upload storage today</h3>
        {data.storage.enabled ? (
          <>
            <p>{storageLine(data.storage.usedBytes, data.storage.capBytes)}</p>
            <progress
              max={100}
              value={pct}
              aria-label="Upload storage used today"
              className="w-full"
            />
            {pct >= 100 ? (
              <p>
                The cap is reached. New uploads are refused until tomorrow (UTC). Submitters are
                only told uploads are unavailable.
              </p>
            ) : null}
          </>
        ) : (
          <p>This form does not accept files.</p>
        )}
      </div>

      <div className="panel space-y-2">
        <h3 className="font-semibold">Identical bursts</h3>
        {bursts.length === 0 ? (
          <p>No bursts of identical responses.</p>
        ) : (
          <ul className="space-y-2">
            {bursts.map((b) => (
              <li key={b.sampleId} className="flex flex-wrap items-center gap-2">
                <span>{b.count} identical responses</span>
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => previewBurst(b.sampleId)}
                >
                  Preview the last 24 hours
                </Button>
              </li>
            ))}
          </ul>
        )}
        {preview ? (
          <div role="status" className="space-y-2">
            <p>
              {preview.count} responses would be archived. They stay in the archive and can be
              restored.
            </p>
            {/* Archiving is reversible and the copy says so; the affirmative in a reversible
                confirmation is primary, not danger. */}
            <Button variant="primary" loading={busy} onClick={archiveBurst}>
              Archive {preview.count}
            </Button>
            <Button variant="ghost" onClick={() => setPreview(null)}>
              Cancel
            </Button>
          </div>
        ) : null}
      </div>

      <div className="panel space-y-2">
        <h3 className="font-semibold">Recent owner actions</h3>
        {data.log.length === 0 ? (
          <p>No actions yet.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {data.log.map((l) => (
              <li key={l.id}>
                {l.action.replace(/_/g, ' ')},{' '}
                <time dateTime={l.createdAt}>
                  {formatMoment(new Date(l.createdAt), currentAppLocale(), 'date-time') ?? ''}
                </time>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
