'use client'

/**
 * Second marking, adjudication and the release of an assessment (spec LMS-153, LMS-154). The second
 * marker enters their own value before the first is shown, a difference beyond one band needs an
 * adjudicator with a reason, and a release states what is still outstanding. A hold on one learner
 * keeps their value hidden while the rest release.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface MarkView {
  markerId: string
  kind: string
  value: number
  comments: string
}

export interface ModerationView {
  submissionId: number
  first: MarkView | null
  second: MarkView | null
  adjudication: { adjudicatorId: string; value: number; reason: string } | null
  final: { value: number | null; source?: string; blocked?: string }
  outstanding: string | null
  disagreement: {
    required: boolean
    first: number
    second: number
    bandA: string | null
    bandB: string | null
    sentence: string
  } | null
  secondView: { first: number | null; comments: string | null; blind: boolean }
}

export interface ReleaseView {
  assignmentId: number
  mode: string
  scheduledAt: number | null
  releasedAt: number | null
  zone: string
  status: string
  learnerDate: string | null
  holds: { learnerId: string; reason: string }[]
  refusal: string | null
  refusalBlockers?: string[]
  outstanding: { submissionId: number; line: string }[]
}

/** The catalog key for what is outstanding on a mark, from the blocked code the server sends. */
export function outstandingKey(blocked: string | undefined): string {
  if (blocked === 'second_missing') return 'l9.mod.blocker.second_mark'
  if (blocked === 'disagreement') return 'l9.mod.blocker.adjudication'
  return 'l9.mod.blocker.first_mark'
}

/** The catalog key for one release blocker code. An unknown code gets the generic line. */
export function blockerKey(code: string): string {
  if (code === 'second_mark') return 'l9.mod.blocker.second_mark'
  if (code === 'adjudication') return 'l9.mod.blocker.adjudication'
  if (code === 'unmarked_criterion') return 'l9.mod.blocker.unmarked_criterion'
  if (code === 'held') return 'l9.mod.blocker.held'
  if (code === 'first_mark') return 'l9.mod.blocker.first_mark'
  return 'l9.mod.blocker.unknown'
}

/** What is still outstanding on a mark, worded by the catalog and never by the server's line. */
export function OutstandingNote({
  view,
  t,
}: {
  view: Pick<ModerationView, 'outstanding' | 'final'>
  t: ReturnType<typeof useAppTranslator>
}) {
  if (!view.outstanding) return null
  return <p className="text-xs text-faint">{t.t(outstandingKey(view.final.blocked))}</p>
}

/** Why a release is refused, from the blocker codes; an empty list gets the generic line. */
export function ReleaseRefusal({
  release,
  t,
}: {
  release: Pick<ReleaseView, 'refusal' | 'refusalBlockers'>
  t: ReturnType<typeof useAppTranslator>
}) {
  if (!release.refusal) return null
  const words = (release.refusalBlockers ?? []).map((code) => t.t(blockerKey(code))).join(', ')
  return <p className="text-xs text-faint">{words || t.t('l9.mod.blocker.unknown')}</p>
}

/** One plain line for a refusal. */
export function moderationErrorKey(code: unknown): string {
  if (code === 'self_marking') return 'l9.mod.err.self'
  if (code === 'blocked') return 'l9.mod.err.blocked'
  if (code === 'no_scale') return 'l9.mod.err.scale'
  if (code === 'second_missing') return 'l9.mod.err.second'
  if (code === 'disagreement') return 'l9.mod.err.disagree'
  if (code === 'reason_required') return 'l9.mod.err.reason'
  if (code === 'note_required') return 'l9.mod.err.note'
  if (code === 'same_value') return 'l9.mod.err.same'
  if (code === 'not_released') return 'l9.mod.err.notReleased'
  return 'l9.mod.err.generic'
}

/** What the second marker reads: their own value, and the first only once theirs is in. */
export function SecondMarkNote({ view, t }: { view: ModerationView; t: Translator }) {
  if (!view.secondView.blind) {
    return (
      <p className="text-xs text-faint" data-testid="second-note">
        {t.t('l9.mod.firstWas')} {view.secondView.first}
      </p>
    )
  }
  return (
    <p className="text-xs text-faint" data-testid="second-note">
      {t.t('l9.mod.blind')}
    </p>
  )
}

const input =
  'w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur'

/**
 * What the panel shows when the server does not verify a course-staff session: the boundary, and no
 * mark, hold, release or schedule control at all.
 */
export function ModerationBoundary({ locale }: { locale?: string }) {
  const t = useAppTranslator(locale)
  return (
    <Panel className="space-y-2 rounded-3xl" dir={t.dir}>
      <h2 className="text-base font-semibold">{t.t('l9.mod.title')}</h2>
      <p role="status" className="text-xs text-faint">
        {t.t('l9.mod.noAuthority')}
      </p>
    </Panel>
  )
}

export function CourseModerationPanel({
  submissionId,
  assignmentId,
  locale: requestedLocale,
}: {
  submissionId: number | null
  assignmentId: number | null
  locale?: string
}) {
  const t = useAppTranslator(requestedLocale)
  const locale = t.locale
  /**
   * Moderation needs a verified course-staff session. The server refuses everyone else, and the
   * panel then offers nothing and says why.
   */
  const [denied, setDenied] = useState(false)
  const [view, setView] = useState<ModerationView | null>(null)
  const [release, setRelease] = useState<ReleaseView | null>(null)
  const [value, setValue] = useState('')
  const [comments, setComments] = useState('')
  const [reason, setReason] = useState('')
  const [learnerId, setLearnerId] = useState('')
  const [holdReason, setHoldReason] = useState('')
  const [correction, setCorrection] = useState('')
  const [correctionReason, setCorrectionReason] = useState('arithmetic_error')
  const [correctionNote, setCorrectionNote] = useState('')
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setDenied(false)
      if (submissionId !== null) {
        setView(
          await apiGet<ModerationView>(`/api/curriculum/moderation?submissionId=${submissionId}`),
        )
      }
      if (assignmentId !== null) {
        setRelease(
          await apiGet<ReleaseView>(`/api/curriculum/moderation?assignmentId=${assignmentId}`),
        )
      }
      setLoad('ok')
    } catch (err) {
      const code = (err as { detail?: { code?: string } })?.detail?.code
      if (code === 'auth_required' || code === 'authority_unavailable') setDenied(true)
      setLoad('error')
    }
  }, [submissionId, assignmentId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  if (submissionId === null && assignmentId === null) return null

  // Marks, holds and moderation records stay hidden when the server does not verify the caller.
  if (denied) return <ModerationBoundary locale={locale} />

  const act = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/curriculum/moderation', 'POST', payload)
      setNote(t.t(done))
      await refresh()
    } catch (err) {
      const detail = (err as { detail?: { code?: string } })?.detail
      setNote(t.t(moderationErrorKey(detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.mod.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.mod.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.mod.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.mod.error')}
        </p>
      ) : (
        <>
          {view ? (
            <div className="space-y-2">
              <SecondMarkNote view={view} t={t} />
              <p className="text-sm">
                {t.t('l9.mod.final')}: {view.final.value ?? t.t('l9.mod.pending')}
                {view.final.source ? ` · ${t.t(`l9.mod.source.${view.final.source}`)}` : ''}
              </p>
              <OutstandingNote view={view} t={t} />
              {view.disagreement?.required ? (
                <p className="text-xs text-faint">
                  {t.t('l9.mod.disagree.required', {
                    first: view.disagreement.first,
                    second: view.disagreement.second,
                    bandA: view.disagreement.bandA ?? t.t('l9.mod.disagree.noBand'),
                    bandB: view.disagreement.bandB ?? t.t('l9.mod.disagree.noBand'),
                  })}
                </p>
              ) : null}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void act(
                    {
                      action: 'mark',
                      submissionId,
                      kind: view.first ? 'second' : 'first',
                      value: Number(value),
                      comments,
                    },
                    'l9.mod.recorded',
                  )
                }}
                className="flex flex-wrap items-end gap-2"
              >
                <label className="w-24 space-y-1 text-xs text-faint">
                  {t.t('l9.mod.value')}
                  <input
                    type="number"
                    step="0.5"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className={input}
                  />
                </label>
                <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                  {t.t('l9.mod.comments')}
                  <input
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    className={input}
                  />
                </label>
                <Button type="submit" disabled={busy}>
                  {t.t('l9.mod.record')}
                </Button>
              </form>
              {view.final.value !== null ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void act(
                      {
                        action: 'correct',
                        submissionId,
                        newValue: Number(correction),
                        reason: correctionReason,
                        note: correctionNote,
                      },
                      'l9.mod.corrected',
                    )
                  }}
                  className="flex flex-wrap items-end gap-2"
                >
                  <label className="w-24 space-y-1 text-xs text-faint">
                    {t.t('l9.mod.correctNew')}
                    <input
                      type="number"
                      step="0.5"
                      value={correction}
                      onChange={(e) => setCorrection(e.target.value)}
                      className={input}
                    />
                  </label>
                  <label className="space-y-1 text-xs text-faint">
                    {t.t('l9.mod.correctReason')}
                    <select
                      value={correctionReason}
                      onChange={(e) => setCorrectionReason(e.target.value)}
                      className={input}
                    >
                      {['arithmetic_error', 'wrong_criterion', 'adjudication', 'other'].map(
                        (reason) => (
                          <option key={reason} value={reason}>
                            {t.t(`l9.mod.reason.${reason}`)}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                  <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                    {t.t('l9.mod.correctNote')}
                    <input
                      value={correctionNote}
                      onChange={(e) => setCorrectionNote(e.target.value)}
                      className={input}
                    />
                  </label>
                  <Button type="submit" disabled={busy}>
                    {t.t('l9.mod.correct')}
                  </Button>
                </form>
              ) : null}
              {view.disagreement?.required ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void act(
                      {
                        action: 'adjudicate',
                        submissionId,
                        value: Number(value),
                        reason,
                      },
                      'l9.mod.adjudicated',
                    )
                  }}
                  className="flex flex-wrap items-end gap-2"
                >
                  <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                    {t.t('l9.mod.reason')}
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className={input}
                    />
                  </label>
                  <Button type="submit" disabled={busy}>
                    {t.t('l9.mod.adjudicate')}
                  </Button>
                </form>
              ) : null}
            </div>
          ) : null}
          {release ? (
            <div className="space-y-2">
              <p className="text-sm">
                {t.t('l9.mod.release')}: {t.t(`l9.mod.status.${release.status}`)}
                {release.learnerDate ? ` · ${release.learnerDate}` : ''} · {release.zone}
              </p>
              <ReleaseRefusal release={release} t={t} />
              {/* No release is scheduled: nothing runs a schedule, so the only release is this one. */}
              <div className="flex flex-wrap items-end gap-2">
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => void act({ action: 'release', assignmentId }, 'l9.mod.released')}
                >
                  {t.t('l9.mod.releaseNow')}
                </Button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void act(
                    { action: 'hold', assignmentId, learnerId, reason: holdReason },
                    'l9.mod.held',
                  )
                }}
                className="flex flex-wrap items-end gap-2"
              >
                <label className="w-32 space-y-1 text-xs text-faint">
                  {t.t('l9.mod.learner')}
                  <input
                    value={learnerId}
                    onChange={(e) => setLearnerId(e.target.value)}
                    className={input}
                  />
                </label>
                <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                  {t.t('l9.mod.holdReason')}
                  <input
                    value={holdReason}
                    onChange={(e) => setHoldReason(e.target.value)}
                    className={input}
                  />
                </label>
                <Button type="submit" disabled={busy}>
                  {t.t('l9.mod.hold')}
                </Button>
              </form>
              <ul className="space-y-1">
                {release.holds.map((hold) => (
                  <li
                    key={hold.learnerId}
                    className="flex items-center justify-between rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-xs"
                  >
                    <span>
                      {hold.learnerId} · {hold.reason}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void act(
                          { action: 'clear-hold', assignmentId, learnerId: hold.learnerId },
                          'l9.mod.cleared',
                        )
                      }
                      className="rounded-xl px-2 py-1 text-faint transition hover:text-current"
                    >
                      {t.t('l9.mod.clear')}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </Panel>
  )
}
