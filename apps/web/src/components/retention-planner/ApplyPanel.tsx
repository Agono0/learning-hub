'use client'

import { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { writeDeviceStorage } from '@/lib/device-storage'
import { type CardCoverage } from '@learning-hub/core/retention-planner/model'
import { apiGet, apiSend } from '@/lib/transport'
import { Button, Callout } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { APPLIED_KEY, pct, type AppliedRecord } from './types'
import { useAppTranslator } from '@/lib/use-app-translator'
import './retention-planner-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface SettingsRes {
  settings: { desiredRetention: number }
}

async function currentGlobal(): Promise<number> {
  const res = await apiGet<SettingsRes>('/api/settings')
  return res.settings.desiredRetention
}

/**
 * Applies a desired retention to the global setting through the existing
 * settings endpoint, only after an explicit confirm. No reschedule, no weights.
 */
export function ApplyPanel({
  candidate,
  coverage,
  baseline,
  fingerprint,
  asOf,
  truncated,
}: {
  candidate: number | null
  coverage: CardCoverage
  /** Retention the model run started from. */
  baseline: number
  /** Fingerprint of the inputs the run read. */
  fingerprint: string
  /** When the model ran. Elapsed time is not part of the fingerprint. */
  asOf: string
  /** The collection was larger than the read limit. */
  truncated: boolean
}) {
  const [now, setNow] = useState<number | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const { t } = useAppTranslator()
  const [message, setMessage] = useState<{ tone: 'accent' | 'danger'; text: string } | null>(null)
  const [record, setRecord] = useState<AppliedRecord | null>(null)
  const [nowError, setNowError] = useState<unknown>(null)

  const loadNow = useCallback(() => {
    setNowError(null)
    currentGlobal()
      .then(setNow)
      .catch((e) => {
        setNow(null)
        setNowError(e)
      })
  }, [])

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(APPLIED_KEY)
      if (raw) setRecord(JSON.parse(raw) as AppliedRecord)
    } catch {
      /* ignore corrupt record */
    }
    loadNow()
  }, [loadNow])

  async function apply() {
    if (candidate === null) return
    setBusy(true)
    setMessage(null)
    try {
      const before = await currentGlobal()
      if (Math.abs(before - baseline) > 1e-9) {
        setNow(before)
        setConfirming(false)
        setMessage({
          tone: 'danger',
          text: `The setting is now ${pct(before)}, but this model started from ${pct(baseline)}. Nothing was changed. Run the model again.`,
        })
        return
      }
      const check = await apiSend<{ fingerprint: string }>('/api/retention-planner', 'POST', {
        fingerprintOnly: true,
      })
      if (check.fingerprint !== fingerprint) {
        setConfirming(false)
        setMessage({
          tone: 'danger',
          text: 'Your cards, weights or retention changed since this model ran. Nothing was changed. Run the model again.',
        })
        return
      }
      await apiSend('/api/settings', 'PUT', { desiredRetention: candidate })
      const rec: AppliedRecord = {
        applied: candidate,
        previous: before,
        at: new Date().toISOString(),
      }
      // The setting is already changed on the server, so a device that refuses the restore point
      // must not skip the confirmation. The record still lives in this page; the message says it
      // will not survive a reload.
      const kept = writeDeviceStorage(APPLIED_KEY, JSON.stringify(rec))
      setRecord(rec)
      setNow(candidate)
      setConfirming(false)
      setMessage({
        tone: 'accent',
        text: kept
          ? `Global retention is now ${pct(candidate)}. You can restore the previous value.`
          : `Global retention is now ${pct(candidate)}. This device could not store the restore point, so you can restore the previous value only until you leave this page.`,
      })
    } catch (e) {
      setMessage({ tone: 'danger', text: writeFailureText(e, 'failure.what.change') })
    } finally {
      setBusy(false)
    }
  }

  async function restore() {
    if (!record) return
    setBusy(true)
    setMessage(null)
    try {
      const live = await currentGlobal()
      if (Math.abs(live - record.applied) > 1e-9) {
        setMessage({
          tone: 'danger',
          text: `Not restored: the setting is now ${pct(live)}, not the ${pct(record.applied)} this planner applied. Something else changed it, so nothing was overwritten.`,
        })
        return
      }
      await apiSend('/api/settings', 'PUT', { desiredRetention: record.previous })
      window.localStorage.removeItem(APPLIED_KEY)
      setRecord(null)
      setNow(record.previous)
      setMessage({ tone: 'accent', text: `Restored global retention to ${pct(record.previous)}.` })
    } catch (e) {
      setMessage({ tone: 'danger', text: writeFailureText(e, 'failure.what.change') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="rp-apply" className="space-y-3 text-sm" data-testid="rp-apply">
      <h2 id="rp-apply" className="text-base font-semibold">
        {t('l6.retention.apply.toggle')}
      </h2>
      <p className="text-tertiary">{t('l6.retention.apply.what')}</p>
      <p data-testid="rp-apply-scope">
        {t('l6.retention.apply.coverage', {
          excluded: coverage.excludedOwnSettings,
          eligible: coverage.eligible,
          new: coverage.excludedNew,
          learning: coverage.excludedLearning,
          relearning: coverage.excludedRelearning,
          suspended: coverage.excludedSuspended,
        })}
      </p>
      <p data-testid="rp-apply-age">
        This model ran at {formatMoment(new Date(asOf), currentAppLocale(), 'date-time') ?? ''}.
        Cards that have come due since then are not noticed, so if the model is old, run it again
        before applying.
      </p>
      {truncated ? <Callout tone="warning">{t('l6.retention.apply.off')}</Callout> : null}
      <p className="text-tertiary" data-testid="rp-apply-atomic">
        {t('l6.retention.apply.atomicity')}
      </p>
      {nowError ? (
        <LocalizedLoadFailure
          error={nowError}
          what={t('failure.what.retentionSetting')}
          onRetry={loadNow}
        />
      ) : (
        <p>
          {/* `{' '}` on purpose: JSX drops whitespace that sits on a line of its own, so the label
              and the value ran together as "Global retention now:90%" in both catalogs (the Arabic
              one ends with its own colon and needs the same space). */}
          {t('l6.retention.apply.globalNow')}{' '}
          <strong>{now === null ? 'unknown' : pct(now)}</strong>
        </p>
      )}
      {candidate !== null && now !== null && Math.abs(now - baseline) > 1e-9 ? (
        record && Math.abs(now - record.applied) < 1e-9 ? (
          <p data-testid="rp-apply-after">{t('l6.retention.apply.changed')}</p>
        ) : (
          <Callout tone="warning">
            The live setting ({pct(now)}) differs from the {pct(baseline)} this model started from.
            Run the model again before applying.
          </Callout>
        )
      ) : null}
      {candidate !== null && !confirming ? (
        <Button
          variant="secondary"
          onClick={() => setConfirming(true)}
          disabled={
            busy ||
            now === null ||
            now === candidate ||
            (now !== null && Math.abs(now - baseline) > 1e-9)
          }
        >
          Review change to {pct(candidate)}
        </Button>
      ) : null}
      {candidate !== null && confirming ? (
        <div role="group" aria-label={t('l6.retention.apply.confirmLabel')} className="space-y-2">
          <p>
            Change global desired retention from{' '}
            <strong>{now === null ? 'its current value' : pct(now)}</strong> to{' '}
            <strong>{pct(candidate)}</strong>?
          </p>
          <div className="flex gap-2">
            <Button onClick={apply} disabled={busy}>
              {t('l6.retention.apply.confirm')}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
      {record ? (
        <div className="space-y-2" data-testid="rp-restore">
          <p>
            Applied {pct(record.applied)} on{' '}
            {formatMoment(new Date(record.at), currentAppLocale(), 'date-time') ?? ''}. Previous
            value was {pct(record.previous)}.
          </p>
          <Button variant="secondary" onClick={restore} disabled={busy}>
            Restore {pct(record.previous)}
          </Button>
        </div>
      ) : null}
      {message ? (
        <Callout tone={message.tone === 'danger' ? 'danger' : 'accent'}>{message.text}</Callout>
      ) : null}
    </section>
  )
}
