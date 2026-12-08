'use client'

/**
 * Asking a tutor for help (spec SOC-1102, SOC-1103). A learner asks one tutor or opens the ask,
 * the tutor accepts or declines with a reason from the fixed list, and an unanswered ask reads as
 * expired rather than as a refusal. No price, rating or score appears anywhere. Logical CSS
 * properties mirror it in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { formatDate, type MessageParams, type Translator } from '@learning-hub/core/i18n/index'
import { DECLINE_REASONS } from '@learning-hub/core/tutoring'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'
import '@/ui/lane-catalogs/subsets/src-components--l9d-tutor-lifecycle'
import { TemporalInput } from '@/components/ui/temporal-input'

export interface RequestView {
  id: string
  learner: string
  tutor: string
  course: string
  topic: string | null
  rangeStart: number
  rangeEnd: number
  mode: 'single' | 'open'
  state: 'pending' | 'accepted' | 'declined' | 'expired'
  declineReason: string | null
  createdAt: number
}

export interface RequestsView {
  incoming: RequestView[]
  mine: RequestView[]
  /** True when the last seven days hold enough declines to suggest the material first (SOC-1107 rule 4). */
  nudge?: boolean
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function askErrorKey(code: unknown): string {
  if (code === 'not_tutor') return 'l9.ask.err.notTutor'
  if (code === 'already_answered') return 'l9.ask.err.alreadyAnswered'
  if (code === 'expired') return 'l9.ask.err.expired'
  if (code === 'bad_reason') return 'l9.ask.err.badReason'
  if (code === 'declined_twice') return 'l9.ask.err.declinedTwice'
  if (code === 'bad_range') return 'l9.ask.err.badRange'
  if (code === 'paused') return 'l9.ask.err.paused'
  if (code === 'ask_limit') return 'l9.ask.err.askLimit'
  return 'l9.ask.err.generic'
}

/**
 * The numbers a refusal carries, so the line names the limit and when it lifts (SOC-1107 rule 2).
 * The date is formatted here in the reader's locale, never inside the catalog, so Arabic gets its
 * own month names and digits without a second copy of the string.
 */
export function askErrorParams(detail: unknown, locale: string): MessageParams | undefined {
  const d = detail as
    | { code?: string; until?: number; resetsAt?: number; count?: number; limit?: number }
    | null
    | undefined
  if (!d || typeof d !== 'object') return undefined
  const when = (at: number) => formatDate(new Date(at), locale, { dateStyle: 'medium' })
  if (d.code === 'paused' && typeof d.until === 'number') {
    return { until: when(d.until), count: d.count ?? 0, window: 90 }
  }
  if (d.code === 'ask_limit' && typeof d.resetsAt === 'number') {
    return { resets: when(d.resetsAt), limit: d.limit ?? 0 }
  }
  return undefined
}

/** The one dismissible line a learner sees after five declines in the window (SOC-1107 rule 4). */
export function CourseNudge({ view, t }: { view: RequestsView | null; t: Translator }) {
  const [shown, setShown] = useState(true)
  if (!view?.nudge || !shown) return null
  return (
    <p
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 text-xs text-faint"
      data-testid="course-nudge"
    >
      <span>{t.t('l9.ask.nudge')}</span>
      <button type="button" className="underline" onClick={() => setShown(false)}>
        {t.t('l9.ask.nudgeDismiss')}
      </button>
    </p>
  )
}

/** The range a learner picked, as the milliseconds the API stores. */
export function rangeFromInputs(from: string, to: string): { start: number; end: number } {
  return { start: new Date(from).getTime(), end: new Date(to).getTime() }
}

export function IncomingRow({
  request,
  t,
  reason,
  busy,
  onReason,
  onAnswer,
}: {
  request: RequestView
  t: Translator
  reason: string
  busy: boolean
  onReason: (value: string) => void
  onAnswer: (id: string, answer: 'accept' | 'decline', reason: string | null) => void
}) {
  return (
    <li
      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="ask-row"
    >
      <p className="text-sm font-medium">{request.course}</p>
      {request.topic ? <p className="text-sm text-faint">{request.topic}</p> : null}
      <p className="text-xs text-faint">
        {formatMoment(new Date(request.rangeStart), currentAppLocale(), 'date-time') ?? ''} -{' '}
        {formatMoment(new Date(request.rangeEnd), currentAppLocale(), 'date-time') ?? ''}
      </p>
      <label className="block space-y-1 text-xs text-faint">
        {t.t('l9.ask.reason')}
        <select
          value={reason}
          onChange={(e) => onReason(e.target.value)}
          className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
        >
          {DECLINE_REASONS.map((r) => (
            <option key={r} value={r}>
              {t.t(`l9.ask.reason.${r}`)}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={busy} onClick={() => onAnswer(request.id, 'accept', null)}>
          {t.t('l9.ask.accept')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => onAnswer(request.id, 'decline', reason)}
        >
          {t.t('l9.ask.decline')}
        </Button>
      </div>
    </li>
  )
}

export function TutorRequestsPanel({
  alias,
  locale: requestedLocale,
}: {
  alias: string
  locale?: string
}) {
  const t = useAppTranslator(requestedLocale)
  const locale = t.locale
  const [view, setView] = useState<RequestsView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [tutor, setTutor] = useState('')
  const [course, setCourse] = useState('')
  const [topic, setTopic] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [mode, setMode] = useState<'single' | 'open'>('single')
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<RequestsView>(`/api/social/tutor-requests`)
      setView(res)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [alias])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const fail = (e: unknown) => {
    const detail = (e as { detail?: { code?: string } })?.detail
    setNote(t.t(askErrorKey(detail?.code), askErrorParams(detail, t.locale)))
  }

  const ask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tutor.trim() || !course.trim() || !from || !to) return
    const { start, end } = rangeFromInputs(from, to)
    setBusy(true)
    try {
      await apiSend('/api/social/tutor-requests', 'POST', {
        action: 'ask',
        learner: alias,
        tutor: tutor.trim(),
        course: course.trim(),
        topic: topic.trim() || undefined,
        rangeStart: start,
        rangeEnd: end,
        mode,
      })
      setNote(t.t('l9.ask.sent'))
      await load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const answer = async (id: string, kind: 'accept' | 'decline', reason: string | null) => {
    setBusy(true)
    try {
      await apiSend('/api/social/tutor-requests', 'POST', {
        action: 'answer',
        requestId: id,
        answer: kind,
        reason: kind === 'decline' ? reason : null,
      })
      setNote(t.t(`l9.ask.state.${kind === 'accept' ? 'accepted' : 'declined'}`))
      await load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.ask.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.ask.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      <CourseNudge view={view} t={t} />
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.ask.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.ask.error')}
        </p>
      ) : (
        <>
          <form onSubmit={ask} className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-xs text-faint">
              {t.t('l9.ask.tutor')}
              <input
                value={tutor}
                onChange={(e) => setTutor(e.target.value)}
                className="w-40 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <label className="space-y-1 text-xs text-faint">
              {t.t('l9.ask.course')}
              <input
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-40 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <label className="space-y-1 text-xs text-faint">
              {t.t('l9.ask.topic')}
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-40 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <label className="space-y-1 text-xs text-faint">
              {t.t('l9.ask.from')}
              <TemporalInput
                type="datetime-local"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <label className="space-y-1 text-xs text-faint">
              {t.t('l9.ask.to')}
              <TemporalInput
                type="datetime-local"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <label className="space-y-1 text-xs text-faint">
              {t.t('l9.ask.mode')}
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value === 'open' ? 'open' : 'single')}
                className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              >
                <option value="single">{t.t('l9.ask.mode.single')}</option>
                <option value="open">{t.t('l9.ask.mode.open')}</option>
              </select>
            </label>
            <Button type="submit" disabled={busy || !tutor.trim() || !course.trim()}>
              {t.t('l9.ask.send')}
            </Button>
          </form>

          <h3 className="text-sm font-medium">{t.t('l9.ask.incoming')}</h3>
          {view.incoming.length === 0 ? (
            <p className="text-sm text-faint">{t.t('l9.ask.incomingEmpty')}</p>
          ) : (
            <ul className="space-y-2">
              {view.incoming.map((r) => (
                <IncomingRow
                  key={r.id}
                  request={r}
                  t={t}
                  reason={reasons[r.id] ?? DECLINE_REASONS[0]}
                  busy={busy}
                  onReason={(value) => setReasons((prev) => ({ ...prev, [r.id]: value }))}
                  onAnswer={(id, kind, reason) => void answer(id, kind, reason)}
                />
              ))}
            </ul>
          )}

          <h3 className="text-sm font-medium">{t.t('l9.ask.mine')}</h3>
          {view.mine.length === 0 ? (
            <p className="text-sm text-faint">{t.t('l9.ask.mineEmpty')}</p>
          ) : (
            <ul className="space-y-2">
              {view.mine.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 backdrop-blur"
                >
                  <span className="text-sm">
                    {r.course} · {r.tutor}
                  </span>
                  <span className="text-xs text-faint">
                    {t.t(`l9.ask.state.${r.state}`)}
                    {r.declineReason ? ` · ${t.t(`l9.ask.reason.${r.declineReason}`)}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Panel>
  )
}
