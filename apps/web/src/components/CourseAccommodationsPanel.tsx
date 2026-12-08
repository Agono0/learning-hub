'use client'

/**
 * Extensions and accommodations (spec LMS-168 to LMS-175). A teacher extends one learner's deadline
 * with a reason, grants extra time on every timed assessment, reviews the live grants each term, and
 * reads the limits statement that says what the app does not verify. A learner sees one plain line
 * about their own accommodation, can ask for a review, and can hide the line from their own view.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { type createTranslator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'
import { TemporalInput } from '@/components/ui/temporal-input'

export interface ExtensionRow {
  id: string
  userId: string
  dueAt: number
  reason: string
  note: string
  grantedBy: string
  grantedAt: number
  withdrawnAt: number | null
  affectsCompletion: boolean
}

export interface ExtensionView {
  assignmentId: number
  dueAt: number | null
  courseEndsAt: number | null
  extensions: ExtensionRow[]
  learners: { userId: string; dueAt: number | null }[]
}

export interface AccommodationRow {
  id: string
  userId: string
  factor: { kind: 'percent'; percent: number } | { kind: 'minutes'; minutes: number }
  reason: string
  note: string
  grantedBy: string
  grantedAt: number
  withdrawnAt: number | null
  hiddenByLearner: boolean
}

export interface ReviewRow {
  reviewId: number | null
  itemKind: string
  itemId: number
  userId: string
  label: string
  decision: 'keep' | 'end' | null
  decidedAt: number | null
  reviewerId: string | null
}

export interface AccommodationView {
  accommodations: AccommodationRow[]
  count: number | null
  reviews: ReviewRow[]
}

const REASONS = ['illness', 'family', 'technical', 'approved_request', 'other'] as const

/** One plain line for a refusal, in both languages. */
export function extensionErrorKey(code: unknown): string {
  if (code === 'reason_required') return 'l9.ext.err.reason'
  if (code === 'past_time') return 'l9.ext.err.past'
  if (code === 'past_course_end') return 'l9.ext.err.end'
  if (code === 'not_later') return 'l9.ext.err.later'
  return 'l9.ext.err.generic'
}

export function accommodationErrorKey(code: unknown): string {
  if (code === 'bad_factor') return 'l9.acc.err.factor'
  if (code === 'reason_required') return 'l9.acc.err.reason'
  return 'l9.acc.err.generic'
}

/** The four limits and what the app does instead, held to the same length as their pair. */
export function limitsPairs(t: ReturnType<typeof createTranslator>) {
  return [
    { limit: t.t('l9.lim.verify'), does: t.t('l9.lim.verify.does') },
    { limit: t.t('l9.lim.detect'), does: t.t('l9.lim.detect.does') },
    { limit: t.t('l9.lim.review'), does: t.t('l9.lim.review.does') },
    { limit: t.t('l9.lim.record'), does: t.t('l9.lim.record.does') },
  ]
}

export function LimitsBlock({ locale }: { locale?: string }) {
  const t = useAppTranslator(locale)
  return (
    <section className="space-y-1" data-testid="limits-block">
      <h3 className="text-sm font-medium">{t.t('l9.lim.title')}</h3>
      <ul className="space-y-1">
        {limitsPairs(t).map((pair) => (
          <li key={pair.limit} className="text-xs text-faint">
            {pair.limit} {pair.does}
          </li>
        ))}
      </ul>
    </section>
  )
}

const field =
  'w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur'

export function CourseAccommodationsPanel({
  courseId,
  assignmentId = null,
  learners = [],
  role = 'teacher',
  learnerId = null,
  locale: requestedLocale,
}: {
  courseId: number | null
  assignmentId?: number | null
  learners?: string[]
  role?: 'owner' | 'teacher' | 'learner'
  learnerId?: string | null
  locale?: string
}) {
  const t = useAppTranslator(requestedLocale)
  const locale = t.locale
  const [ext, setExt] = useState<ExtensionView | null>(null)
  const [acc, setAcc] = useState<AccommodationView | null>(null)
  const [line, setLine] = useState<string | null>(null)
  const [ownId, setOwnId] = useState<number | null>(null)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [learner, setLearner] = useState(learners[0] ?? '')
  const [due, setDue] = useState('')
  const [reason, setReason] = useState<string>('illness')
  const [extNote, setExtNote] = useState('')
  const [factorKind, setFactorKind] = useState<'percent' | 'minutes'>('percent')
  const [percent, setPercent] = useState('25')
  const [minutes, setMinutes] = useState('20')
  const [hidden, setHidden] = useState(false)

  const refresh = useCallback(async () => {
    if (courseId === null) return
    try {
      if (role === 'learner') {
        const res = await apiGet<{ line: string | null; accommodationId: number | null }>(
          `/api/curriculum/accommodations?courseId=${courseId}&locale=${locale}`,
        )
        setLine(res.line)
        setOwnId(res.accommodationId)
      } else {
        const res = await apiGet<AccommodationView>(
          `/api/curriculum/accommodations?courseId=${courseId}`,
        )
        setAcc(res)
        if (assignmentId !== null) {
          const view = await apiGet<ExtensionView>(
            `/api/curriculum/extensions?assignmentId=${assignmentId}`,
          )
          setExt(view)
        }
      }
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId, assignmentId, role, learnerId, locale])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  if (courseId === null) return null

  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true)
    try {
      await fn()
      setNote(t.t(done))
      await refresh()
    } catch (err) {
      const code = (err as { detail?: { code?: string } })?.detail?.code
      setNote(t.t(extensionErrorKey(code)))
    } finally {
      setBusy(false)
    }
  }

  const header = (
    <div className="space-y-1">
      <h2 className="text-base font-semibold">{t.t('l9.ext.title')}</h2>
      <p className="text-xs text-faint">{t.t('l9.ext.intro')}</p>
    </div>
  )

  if (role === 'learner') {
    return (
      <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
        {header}
        <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
          {note}
        </p>
        {load === 'loading' ? (
          <p role="status" className="text-sm text-faint">
            {t.t('l9.acc.loading')}
          </p>
        ) : load === 'error' ? (
          <p role="alert" className="text-sm text-faint">
            {t.t('l9.acc.error')}
          </p>
        ) : line && !hidden ? (
          <div className="space-y-2">
            <p className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 text-sm">
              {line}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={busy}
                onClick={() =>
                  void run(
                    () =>
                      apiSend('/api/curriculum/accommodations', 'POST', {
                        action: 'request',
                        courseId,
                        userId: learnerId ?? '',
                      }),
                    'l9.acc.asked',
                  )
                }
              >
                {t.t('l9.acc.ask')}
              </Button>
              <button
                type="button"
                disabled={busy || ownId === null}
                onClick={() => {
                  setHidden(true)
                  void run(
                    () =>
                      apiSend('/api/curriculum/accommodations', 'POST', {
                        action: 'hide',
                        accommodationId: ownId,
                        hidden: true,
                      }),
                    'l9.acc.hidden',
                  )
                }}
                className="rounded-xl px-2 py-1 text-xs text-faint transition hover:text-current"
              >
                {t.t('l9.acc.hide')}
              </button>
            </div>
          </div>
        ) : null}
        <LimitsBlock locale={locale} />
      </Panel>
    )
  }

  return (
    <Panel className="space-y-5 rounded-3xl" dir={t.dir}>
      {header}
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      <p className="text-xs text-faint">{t.t('l9.acc.teacherNote')}</p>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.acc.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.acc.error')}
        </p>
      ) : (
        <>
          {assignmentId !== null ? (
            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t.t('l9.ext.grant')}</h3>
              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                  {t.t('l9.ext.learner')}
                  <select
                    value={learner}
                    onChange={(e) => setLearner(e.target.value)}
                    className={field}
                  >
                    {learners.map((userId) => (
                      <option key={userId} value={userId}>
                        {userId}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs text-faint">
                  {t.t('l9.ext.due')}
                  <TemporalInput
                    type="datetime-local"
                    value={due}
                    onChange={(e) => setDue(e.target.value)}
                    className={field}
                  />
                </label>
                <label className="space-y-1 text-xs text-faint">
                  {t.t('l9.ext.reason')}
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className={field}
                  >
                    {REASONS.map((code) => (
                      <option key={code} value={code}>
                        {t.t(`l9.ext.reason.${code}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                  {t.t('l9.ext.note')}
                  <input
                    value={extNote}
                    onChange={(e) => setExtNote(e.target.value)}
                    className={field}
                  />
                </label>
                <Button
                  type="button"
                  disabled={busy || due === ''}
                  onClick={() =>
                    void run(
                      () =>
                        apiSend('/api/curriculum/extensions', 'POST', {
                          action: 'grant',
                          assignmentId,
                          userId: learner,
                          dueAt: new Date(due).getTime(),
                          reason,
                          note: extNote,
                        }),
                      'l9.ext.granted',
                    )
                  }
                >
                  {t.t('l9.ext.grant')}
                </Button>
              </div>
              {ext && ext.extensions.length > 0 ? (
                <ul className="space-y-1">
                  {ext.extensions.map((row) => (
                    <li
                      key={row.id}
                      className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-xs"
                    >
                      <span className="min-w-0 flex-1">
                        {row.userId} ·{' '}
                        {formatMoment(new Date(row.dueAt), currentAppLocale(), 'date') ?? ''} ·{' '}
                        {t.t(`l9.ext.reason.${row.reason}`)}
                        {row.affectsCompletion ? ` · ${t.t('l9.ext.affects')}` : ''}
                        {row.withdrawnAt === null ? '' : ` · ${t.t('l9.ext.withdrawn')}`}
                      </span>
                      {row.withdrawnAt === null ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void run(
                              () =>
                                apiSend('/api/curriculum/extensions', 'POST', {
                                  action: 'withdraw',
                                  extensionId: Number(row.id),
                                }),
                              'l9.ext.withdrawn',
                            )
                          }
                          className="rounded-xl px-2 py-1 text-xs text-faint transition hover:text-current"
                        >
                          {t.t('l9.ext.withdraw')}
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-faint">{t.t('l9.ext.none')}</p>
              )}
            </section>
          ) : null}
          <section className="space-y-2">
            <h3 className="text-sm font-medium">{t.t('l9.acc.grant')}</h3>
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                {t.t('l9.acc.factor')}
                <select
                  value={factorKind}
                  onChange={(e) => setFactorKind(e.target.value as 'percent' | 'minutes')}
                  className={field}
                >
                  <option value="percent">{t.t('l9.acc.percent')}</option>
                  <option value="minutes">{t.t('l9.acc.minutes')}</option>
                </select>
              </label>
              {factorKind === 'percent' ? (
                <label className="space-y-1 text-xs text-faint">
                  {t.t('l9.acc.percent')}
                  <select
                    value={percent}
                    onChange={(e) => setPercent(e.target.value)}
                    className={field}
                  >
                    <option value="25">{t.t('l9.acc.percent25')}</option>
                    <option value="50">{t.t('l9.acc.percent50')}</option>
                  </select>
                </label>
              ) : (
                <label className="w-24 space-y-1 text-xs text-faint">
                  {t.t('l9.acc.minutes')}
                  <input
                    type="number"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    className={field}
                  />
                </label>
              )}
              <label className="space-y-1 text-xs text-faint">
                {t.t('l9.ext.reason')}
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className={field}
                >
                  {REASONS.map((code) => (
                    <option key={code} value={code}>
                      {t.t(`l9.ext.reason.${code}`)}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                type="button"
                disabled={busy || learner === ''}
                onClick={() =>
                  void run(
                    () =>
                      apiSend('/api/curriculum/accommodations', 'POST', {
                        action: 'grant',
                        courseId,
                        userId: learner,
                        factor:
                          factorKind === 'percent'
                            ? { kind: 'percent', percent: Number(percent) }
                            : { kind: 'minutes', minutes: Number(minutes) },
                        reason,
                        note: extNote,
                      }),
                    'l9.acc.granted',
                  )
                }
              >
                {t.t('l9.acc.grant')}
              </Button>
            </div>
            {acc && acc.accommodations.length > 0 ? (
              <ul className="space-y-1">
                {acc.accommodations.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-xs"
                  >
                    <span className="min-w-0 flex-1">
                      {row.userId} ·{' '}
                      {row.factor.kind === 'percent'
                        ? t.t(`l9.acc.percent${row.factor.percent}`)
                        : t.t('l9.acc.minutesCount', { n: row.factor.minutes })}
                      {row.withdrawnAt === null ? '' : ` · ${t.t('l9.ext.withdrawn')}`}
                    </span>
                    {row.withdrawnAt === null ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void run(
                            () =>
                              apiSend('/api/curriculum/accommodations', 'POST', {
                                action: 'withdraw',
                                accommodationId: Number(row.id),
                              }),
                            'l9.acc.withdrawn',
                          )
                        }
                        className="rounded-xl px-2 py-1 text-xs text-faint transition hover:text-current"
                      >
                        {t.t('l9.acc.withdraw')}
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-faint">{t.t('l9.acc.none')}</p>
            )}
          </section>
          {acc && acc.reviews.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t.t('l9.acc.review')}</h3>
              <ul className="space-y-1">
                {acc.reviews.map((row) => (
                  <li
                    key={`${row.itemKind}-${row.itemId}`}
                    className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-xs"
                  >
                    <span className="min-w-0 flex-1">
                      {row.userId} · {row.label} ·{' '}
                      {row.decision === null
                        ? t.t('l9.acc.unreviewed')
                        : t.t(`l9.acc.${row.decision}`)}
                    </span>
                    {row.decision === null && row.reviewId !== null ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void run(
                              () =>
                                apiSend('/api/curriculum/accommodations', 'POST', {
                                  action: 'review',
                                  reviewId: row.reviewId,
                                  decision: 'keep',
                                }),
                              'l9.acc.reviewed',
                            )
                          }
                          className="rounded-xl px-2 py-1 text-xs text-faint transition hover:text-current"
                        >
                          {t.t('l9.acc.keep')}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void run(
                              () =>
                                apiSend('/api/curriculum/accommodations', 'POST', {
                                  action: 'review',
                                  reviewId: row.reviewId,
                                  decision: 'end',
                                }),
                              'l9.acc.reviewed',
                            )
                          }
                          className="rounded-xl px-2 py-1 text-xs text-faint transition hover:text-current"
                        >
                          {t.t('l9.acc.end')}
                        </button>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
      <LimitsBlock locale={locale} />
    </Panel>
  )
}
