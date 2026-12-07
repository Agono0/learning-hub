'use client'

/**
 * The certificate after it is issued (spec LMS-131, LMS-132, LMS-133, LMS-134). Shows the code,
 * its state and its expiry as a sentence, the earlier issues, and the actions that apply: re-issue
 * with the same code once the latest audit passes, re-certify an expired one under a new code, and
 * the name to show on a code check. Course staff also revoke (permanent, with an internal reason
 * that is shown to staff only) and set the validity period. Anyone signed in can check a code.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { ReadOutcome } from '@/components/ReadOutcome'
import { useReadResult } from '@/lib/read-state'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface CertificateRow {
  courseTitle: string
  code: string
  state: 'issued' | 'revoked' | 'expired'
  issuedAt: string
  reissuedAt: string | null
  expiresAt: string | null
  holderName: string | null
  history: { code: string; issuedAt: string; expiresAt: string | null; reason: string }[]
  revoked?: { at: string; reason: string; note: string } | null
  reissueDue: boolean
  validityMonths: number | null
}
export interface CheckRow {
  found: boolean
  state?: 'issued' | 'revoked' | 'expired'
  courseTitle?: string
  issuedAt?: string
  expiresAt?: string | null
  holderName?: string
  legacy?: boolean
}

const day = (iso: string, locale: string) =>
  new Date(iso).toLocaleDateString(locale, { timeZone: 'UTC' })

/** The expiry as one sentence: a date, or that the certificate never expires. */
export function expiryLine(
  c: Pick<CertificateRow, 'state' | 'expiresAt'>,
  t: Translator,
  locale: string,
) {
  if (c.expiresAt === null) return t.t('l9.cert.noExpiry')
  return c.state === 'expired'
    ? t.t('l9.cert.expiredOn', { date: day(c.expiresAt, locale) })
    : t.t('l9.cert.expires', { date: day(c.expiresAt, locale) })
}

export function CertificateBody({
  cert,
  t,
  locale,
}: {
  cert: CertificateRow | null
  t: Translator
  locale?: string
}) {
  if (!cert) return <p className="text-sm text-faint">{t.t('l9.cert.none')}</p>
  return (
    <div className="space-y-2" data-testid="certificate">
      <p className="text-sm font-semibold" dir="auto">
        {cert.courseTitle}
      </p>
      <p className="text-sm">
        {t.t('l9.cert.code')}{' '}
        <bdi dir="ltr" className="font-mono" data-testid="cert-code">
          {cert.code}
        </bdi>
      </p>
      <p className="text-sm" data-testid="cert-state">
        {t.t(`l9.cert.state.${cert.state}`)}
      </p>
      <p className="text-xs text-faint">
        {t.t('l9.cert.issued')} {day(cert.issuedAt, t.locale)}
        {cert.reissuedAt
          ? ` · ${t.t('l9.cert.reissuedOn', { date: day(cert.reissuedAt, t.locale) })}`
          : ''}
      </p>
      {cert.state !== 'revoked' ? (
        <p className="text-xs text-faint" data-testid="cert-expiry">
          {expiryLine(cert, t, t.locale)}
        </p>
      ) : null}
      {cert.revoked ? (
        <p className="text-xs text-faint" data-testid="cert-revoked-internal">
          {t.t('l9.cert.revokedInternal')}: {t.t(`l9.cert.reason.${cert.revoked.reason}`)}
          {cert.revoked.note ? ` · ${cert.revoked.note}` : ''}
        </p>
      ) : null}
      {cert.history.length ? (
        <div data-testid="cert-history">
          <h3 className="text-sm font-semibold">{t.t('l9.cert.history')}</h3>
          <ul className="space-y-1 text-xs text-faint">
            {cert.history.map((h, i) => (
              <li key={`${h.code}-${i}`}>
                <bdi dir="ltr">{h.code}</bdi> · {day(h.issuedAt, t.locale)} ·{' '}
                {t.t(`l9.cert.history.${h.reason}`)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

export function CheckResult({
  check,
  t,
  locale,
}: {
  check: CheckRow
  t: Translator
  locale?: string
}) {
  if (!check.found) {
    return (
      <p role="status" className="text-sm" data-testid="check-none">
        {t.t('l9.cert.check.notFound')}
      </p>
    )
  }
  return (
    <div role="status" className="space-y-1 text-sm" data-testid="check-found">
      <p className="font-medium">
        {t.t('l9.cert.check.found')} · {t.t(`l9.cert.state.${check.state ?? 'issued'}`)}
      </p>
      {check.courseTitle ? (
        <p>
          {t.t('l9.cert.check.course')}: {check.courseTitle}
        </p>
      ) : null}
      {check.issuedAt ? (
        <p>
          {t.t('l9.cert.check.date')}: {day(check.issuedAt, t.locale)}
        </p>
      ) : null}
      {check.state === 'expired' && check.expiresAt ? (
        <p>{t.t('l9.cert.expiredOn', { date: day(check.expiresAt, t.locale) })}</p>
      ) : null}
      {check.holderName ? <p dir="auto">{check.holderName}</p> : null}
      {check.legacy ? <p className="text-xs text-faint">{t.t('l9.cert.check.legacy')}</p> : null}
    </div>
  )
}

const REASONS = ['issued_in_error', 'course_withdrawn', 'integrity_finding'] as const

export function CertificatePanel({
  courseId,
  locale,
}: {
  courseId: number
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [cert, setCert] = useState<CertificateRow | null>(null)
  const [staff, setStaff] = useState(false)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [holder, setHolder] = useState('')
  const [months, setMonths] = useState('')
  const [reason, setReason] = useState<(typeof REASONS)[number]>('issued_in_error')
  const [revokeNote, setRevokeNote] = useState('')
  const [typed, setTyped] = useState('')
  const [check, setCheck] = useState<CheckRow | null>(null)
  const [learner, setLearner] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const q = new URLSearchParams({ courseId: String(courseId) })
      if (learner !== null) q.set('learnerId', learner)
      const res = await apiGet<{ staff: boolean; certificate: CertificateRow | null }>(
        `/api/curriculum/certificate-lifecycle?${q.toString()}`,
      )
      setCert(res.certificate)
      setStaff(Boolean(res.staff))
      setHolder(res.certificate?.holderName ?? '')
      setMonths(res.certificate?.validityMonths ? String(res.certificate.validityMonths) : '')
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId, learner])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  // Who the course has, so staff can read and act for one learner at a time. Only staff ask: a
  // learner sees their own certificate and no list of anyone else. The read is `useReadResult`,
  // not a `catch` that writes `[]`: a rejection used to leave the picker simply absent, which
  // reads as a course with nobody enrolled when nobody ever answered (#5662 census).
  const roster = useReadResult(
    async () => {
      const res = await apiGet<{ learners?: { userId: string }[] }>(
        `/api/curriculum/enrolments?courseId=${courseId}&roster=1`,
      )
      return (res.learners ?? []).map((row) => row.userId)
    },
    `${courseId}`,
    { enabled: staff },
  )

  const errText = (e: unknown) => {
    const code = e instanceof Error ? e.message : ''
    const key = `l9.cert.err.${code}`
    const text = t.t(key)
    return text === key ? t.t('l9.cert.err.generic') : text
  }

  const send = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/curriculum/certificate-lifecycle', 'POST', {
        courseId,
        ...(learner === null ? {} : { learnerId: learner }),
        ...payload,
      })
      setNote(t.t(done))
      await refresh()
    } catch (e) {
      setNote(errText(e))
    } finally {
      setBusy(false)
    }
  }

  const runCheck = async () => {
    setBusy(true)
    try {
      const res = await apiGet<{ check: CheckRow }>(
        `/api/curriculum/certificate-check?code=${encodeURIComponent(typed.trim())}`,
      )
      setCheck(res.check)
      setNote(null)
    } catch (e) {
      setCheck(null)
      setNote(errText(e))
    } finally {
      setBusy(false)
    }
  }

  const field =
    '[@media(pointer:coarse)]:min-h-11 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current'

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir} data-testid="certificate-panel">
      <h2 className="text-base font-semibold">{t.t('l9.cert.title')}</h2>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {staff ? (
        <ReadOutcome state={roster.state} what={t.t('l9.cert.roster')} onRetry={roster.reload}>
          {(ids) =>
            ids.length === 0 ? null : (
              <label className="flex flex-wrap items-center gap-2 text-xs text-faint">
                {t.t('l9.cert.learner')}
                <select
                  data-testid="cert-learner"
                  className={field}
                  value={learner ?? ''}
                  onChange={(e) => setLearner(e.target.value === '' ? null : e.target.value)}
                >
                  <option value="">{t.t('l9.cert.learnerYou')}</option>
                  {ids.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
              </label>
            )
          }
        </ReadOutcome>
      ) : null}
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.cert.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.cert.loadError')}
        </p>
      ) : (
        <CertificateBody cert={cert} t={t} locale={locale} />
      )}
      {cert && cert.reissueDue ? (
        <div className="space-y-2" data-testid="cert-reissue">
          <p className="text-sm">{t.t('l9.cert.reissueDue')}</p>
          <Button
            type="button"
            disabled={busy}
            onClick={() => void send({ action: 'reissue' }, 'l9.cert.reissued')}
          >
            {t.t('l9.cert.reissue')}
          </Button>
        </div>
      ) : null}
      {cert && cert.state === 'expired' ? (
        <Button
          type="button"
          disabled={busy}
          onClick={() => void send({ action: 'recertify' }, 'l9.cert.recertified')}
        >
          {t.t('l9.cert.recertify')}
        </Button>
      ) : null}
      {cert && cert.state !== 'revoked' ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            void send(
              { action: 'holder', name: holder.trim() === '' ? null : holder },
              'l9.cert.holderSaved',
            )
          }}
        >
          <label className="flex flex-wrap items-center gap-2 text-xs text-faint">
            {t.t('l9.cert.holder')}
            <input
              value={holder}
              maxLength={80}
              onChange={(e) => setHolder(e.target.value)}
              className={field}
            />
          </label>
          <p className="text-xs text-faint">{t.t('l9.cert.holderHint')}</p>
          <Button type="submit" disabled={busy}>
            {t.t('l9.cert.holderSave')}
          </Button>
        </form>
      ) : null}
      {staff ? (
        <form
          className="space-y-2"
          data-testid="cert-validity"
          onSubmit={(e) => {
            e.preventDefault()
            void send(
              { action: 'validity', months: months.trim() === '' ? null : Number(months) },
              'l9.cert.validitySaved',
            )
          }}
        >
          <label className="flex flex-wrap items-center gap-2 text-xs text-faint">
            {t.t('l9.cert.validity')}
            <input
              type="number"
              min={1}
              max={120}
              value={months}
              onChange={(e) => setMonths(e.target.value)}
              className={`${field} w-24`}
            />
          </label>
          <p className="text-xs text-faint">{t.t('l9.cert.validityHint')}</p>
          <Button type="submit" disabled={busy}>
            {t.t('l9.cert.validitySave')}
          </Button>
        </form>
      ) : null}
      {staff && cert && cert.state !== 'revoked' ? (
        <form
          className="space-y-2"
          data-testid="cert-revoke"
          onSubmit={(e) => {
            e.preventDefault()
            void send({ action: 'revoke', reason, note: revokeNote }, 'l9.cert.revokeDone')
          }}
        >
          <h3 className="text-sm font-semibold">{t.t('l9.cert.revokeTitle')}</h3>
          <p className="text-xs text-faint">{t.t('l9.cert.revokeWarn')}</p>
          <label className="flex flex-wrap items-center gap-2 text-xs text-faint">
            {t.t('l9.cert.revokeReason')}
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as (typeof REASONS)[number])}
              className={field}
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {t.t(`l9.cert.reason.${r}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-wrap items-center gap-2 text-xs text-faint">
            {t.t('l9.cert.revokeNote')}
            <input
              value={revokeNote}
              maxLength={500}
              onChange={(e) => setRevokeNote(e.target.value)}
              className={field}
            />
          </label>
          <Button type="submit" disabled={busy}>
            {t.t('l9.cert.revoke')}
          </Button>
        </form>
      ) : null}
      <form
        className="space-y-2"
        data-testid="cert-check"
        onSubmit={(e) => {
          e.preventDefault()
          void runCheck()
        }}
      >
        <h3 className="text-sm font-semibold">{t.t('l9.cert.check.title')}</h3>
        <label className="flex flex-wrap items-center gap-2 text-xs text-faint">
          {t.t('l9.cert.check.label')}
          <input
            dir="ltr"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className={`${field} font-mono`}
            autoComplete="off"
          />
        </label>
        <Button type="submit" disabled={busy || typed.trim() === ''}>
          {t.t('l9.cert.check.go')}
        </Button>
        {check ? <CheckResult check={check} t={t} locale={locale} /> : null}
      </form>
    </Panel>
  )
}
