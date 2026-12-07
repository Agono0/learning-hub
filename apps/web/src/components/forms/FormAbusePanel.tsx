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
import { abuseTotals, abuseKindCode, abuseActionCode } from '@/lib/form-owner'
import { formatBytes } from '@/lib/form-fill'
import { Button, Callout } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './forms-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'
import { LoadFailure } from '@/ui/LoadFailure'
import { GlassPanel } from '@/components/ui/glass-panel'

interface AbuseData {
  counts: { kind: string; day: string; count: number }[]
  log: { id: string; actor: string; action: string; createdAt: string }[]
  storage: { enabled: boolean; usedBytes: number; capBytes: number }
}

/** The window a burst is measured over: the copy that names it reads the same number. */
const BURST_WINDOW_HOURS = 24

export function FormAbusePanel({ formId, ownerId }: { formId: string; ownerId: string }) {
  const { t, dir } = useAppTranslator()
  const [data, setData] = useState<AbuseData | null>(null)
  const [bursts, setBursts] = useState<{ sampleId: string; count: number }[]>([])
  const [preview, setPreview] = useState<{ sampleId: string; count: number } | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  // The read that did not happen, kept as the error itself: `LoadFailure` names what did not
  // load, says what to do and offers the retry, in the reader's language. The string below is
  // the write path's, which is a different sentence.
  const [loadError, setLoadError] = useState<unknown>(null)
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
      setLoadError(null)
    } catch (e) {
      setLoadError(e)
    }
  }, [formId])
  useEffect(() => {
    void load()
  }, [load])

  /** The window is the last BURST_WINDOW_HOURS: a burst is a recent flood. */
  const windowNow = () => ({
    since: new Date(Date.now() - BURST_WINDOW_HOURS * 60 * 60 * 1000).toISOString(),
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
      setMessage(t('l7.forms.abuse.archived', { count: r.archived }))
      setPreview(null)
      await load()
    } catch (e) {
      setError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  if (!data)
    return loadError ? (
      <LoadFailure error={loadError} what="failure.what.this" onRetry={() => void load()} />
    ) : (
      <p role="status">{t('l7.common.loading')}</p>
    )
  const totals = abuseTotals(data.counts)
  const pct = data.storage.capBytes
    ? Math.min(100, (data.storage.usedBytes / data.storage.capBytes) * 100)
    : 0
  return (
    <section aria-labelledby="fa-title" dir={dir} className="space-y-4">
      <h2 id="fa-title" className="text-lg font-semibold">
        {t('l7.forms.abuse.title')}
      </h2>
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {message ? <Callout tone="success">{message}</Callout> : null}

      <GlassPanel radius={18} className="space-y-2 p-4">
        <h3 className="font-semibold">{t('l7.forms.abuse.refused.title')}</h3>
        {totals.length === 0 ? (
          <p>{t('l7.forms.abuse.refused.none')}</p>
        ) : (
          <ul className="space-y-1">
            {totals.map((row) => (
              <li key={row.kind} className="flex justify-between gap-2">
                <span>{t(`l7.forms.abuse.kind.${abuseKindCode(row.kind)}`)}</span>
                <strong>{row.count}</strong>
              </li>
            ))}
          </ul>
        )}
      </GlassPanel>

      <GlassPanel radius={18} className="space-y-2 p-4">
        <h3 className="font-semibold">{t('l7.forms.abuse.storage.title')}</h3>
        {data.storage.enabled ? (
          <>
            <p>
              {t('l7.forms.abuse.storage.line', {
                used: formatBytes(data.storage.usedBytes),
                cap: formatBytes(data.storage.capBytes),
                pct: String(Math.round(pct)),
              })}
            </p>
            <progress
              max={100}
              value={pct}
              aria-label={t('l7.forms.abuse.storage.aria')}
              className="w-full"
            />
            {pct >= 100 ? <p>{t('l7.forms.abuse.storage.cap')}</p> : null}
          </>
        ) : (
          <p>{t('l7.forms.abuse.storage.off')}</p>
        )}
      </GlassPanel>

      <GlassPanel radius={18} className="space-y-2 p-4">
        <h3 className="font-semibold">{t('l7.forms.abuse.bursts.title')}</h3>
        {bursts.length === 0 ? (
          <p>{t('l7.forms.abuse.bursts.none')}</p>
        ) : (
          <ul className="space-y-2">
            {bursts.map((b) => (
              <li key={b.sampleId} className="flex flex-wrap items-center gap-2">
                <span>{t('l7.forms.abuse.bursts.count', { count: b.count })}</span>
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => previewBurst(b.sampleId)}
                >
                  {t('l7.forms.abuse.bursts.preview', { hours: BURST_WINDOW_HOURS })}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {preview ? (
          <div role="status" className="space-y-2">
            <p>{t('l7.forms.abuse.bursts.would', { count: preview.count })}</p>
            {/* Archiving is reversible and the copy says so; the affirmative in a reversible
                confirmation is primary, not danger. */}
            <Button variant="primary" loading={busy} onClick={archiveBurst}>
              {t('l7.forms.abuse.bursts.archive', { count: preview.count })}
            </Button>
            <Button variant="ghost" onClick={() => setPreview(null)}>
              {t('l7.forms.abuse.cancel')}
            </Button>
          </div>
        ) : null}
      </GlassPanel>

      <GlassPanel radius={18} className="space-y-2 p-4">
        <h3 className="font-semibold">{t('l7.forms.abuse.log.title')}</h3>
        {data.log.length === 0 ? (
          <p>{t('l7.forms.abuse.log.none')}</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {data.log.map((l) => (
              <li key={l.id}>
                {t(`l7.forms.abuse.action.${abuseActionCode(l.action)}`)},{' '}
                <time dateTime={l.createdAt}>
                  {formatMoment(new Date(l.createdAt), currentAppLocale(), 'date-time') ?? ''}
                </time>
              </li>
            ))}
          </ul>
        )}
      </GlassPanel>
    </section>
  )
}
