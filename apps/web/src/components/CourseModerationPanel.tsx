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
import './shared-lane-catalogs'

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
  disagreement: { required: boolean; sentence: string } | null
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
  outstanding: { submissionId: number; line: string }[]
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
  'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-current backdrop-blur'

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
  locale,
}: {
  submissionId: number | null
  assignmentId: number | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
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
  // The adjudicated mark has its own field (#2601): the form used to submit `Number(value)`, which
  // is the second-mark field above, so an untouched field adjudicated 0.
  const [adjudicateMark, setAdjudicateMark] = useState('')
  // Which destructive action is waiting for its second click (#2601).
  const [confirming, setConfirming] = useState<'adjudicate' | 'release' | null>(null)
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
              {view.outstanding ? <p className="text-xs text-faint">{view.outstanding}</p> : null}
              {view.disagreement?.required ? (
                <p className="text-xs text-faint">{view.disagreement.sentence}</p>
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
                <label className="field-grow space-y-1 text-xs text-faint">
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
                  <label className="field-grow space-y-1 text-xs text-faint">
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
                    const mark = adjudicateValue(adjudicateMark)
                    // Nothing to adjudicate with: the field belongs to this form and is refused
                    // empty rather than recording a zero (#2601).
                    if (mark === null) return
                    // A decided mark cannot be taken back from here, so the first click asks.
                    if (confirming !== 'adjudicate') {
                      setConfirming('adjudicate')
                      return
                    }
                    setConfirming(null)
                    void act(
                      {
                        action: 'adjudicate',
                        submissionId,
                        value: mark,
                        reason,
                      },
                      'l9.mod.adjudicated',
                    )
                  }}
                  className="flex flex-wrap items-end gap-2"
                >
                  <label className="w-24 space-y-1 text-xs text-faint">
                    {t.t('l9.mod.value')}
                    <input
                      type="number"
                      step="0.5"
                      value={adjudicateMark}
                      onChange={(e) => {
                        setAdjudicateMark(e.target.value)
                        setConfirming(null)
                      }}
                      className={input}
                    />
                  </label>
                  <label className="field-grow space-y-1 text-xs text-faint">
                    {t.t('l9.mod.reason')}
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className={input}
                    />
                  </label>
                  {confirming === 'adjudicate' && (
                    <Button type="button" variant="ghost" onClick={() => setConfirming(null)}>
                      {t.t('l9.mod.cancel')}
                    </Button>
                  )}
                  <Button type="submit" disabled={busy || adjudicateValue(adjudicateMark) === null}>
                    {confirming === 'adjudicate'
                      ? t.t('l9.mod.confirmAdjudicate')
                      : t.t('l9.mod.adjudicate')}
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
              {release.refusal ? <p className="text-xs text-faint">{release.refusal}</p> : null}
              {/* No release is scheduled: nothing runs a schedule, so the only release is this one. */}
              <div className="flex flex-wrap items-end gap-2">
                {confirming === 'release' && (
                  <Button type="button" variant="ghost" onClick={() => setConfirming(null)}>
                    {t.t('l9.mod.cancel')}
                  </Button>
                )}
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    // Release runs now and cannot be undone from this screen: the first click asks.
                    if (confirming !== 'release') {
                      setConfirming('release')
                      return
                    }
                    setConfirming(null)
                    void act({ action: 'release', assignmentId }, 'l9.mod.released')
                  }}
                >
                  {confirming === 'release'
                    ? t.t('l9.mod.confirmRelease')
                    : t.t('l9.mod.releaseNow')}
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
                <label className="field-grow space-y-1 text-xs text-faint">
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
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-xs"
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

/**
 * The mark an adjudication submits, or null when the field is empty or not a number (#2601).
 *
 * The form used to submit `Number(value)` from the second-mark field, so an untouched field sent
 * 0 and recorded a zero the moderator never chose. An adjudication is a decision about someone's
 * grade; it is refused rather than guessed.
 */
export function adjudicateValue(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}
