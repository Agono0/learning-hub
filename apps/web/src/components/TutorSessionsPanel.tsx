'use client'

/**
 * Tutoring sessions (spec SOC-1104, SOC-1502). Confirm a session, keep a note that the other side
 * sees only when shared, mark it missed just after it was due, or end it. Only the two people in
 * the session see it. Logical CSS properties mirror it in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { MISSED_WINDOW_MS } from '@learning-hub/core/tutoring'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { StatementList } from '@/components/TutorStatementsNote'
import { TutorNotesPanel } from '@/components/TutorNotesPanel'
import { RatingSummary, type RatingAggregateView } from '@/components/TutorRatingSummary'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'
import '@/ui/lane-catalogs/subsets/src-components--l9d-tutor-lifecycle'
import '@/ui/lane-catalogs/subsets/src-components--wiring-S6-AE'

export interface SessionView {
  id: string
  role: 'tutor' | 'learner'
  other: string
  course: string
  topic: string | null
  startsAt: number
  endsAt: number
  state: 'scheduled' | 'held' | 'missed' | 'cancelled'
  cancelledBy?: string | null
  reportFiled: boolean
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function sessionErrorKey(code: unknown): string {
  if (code === 'not_party') return 'l9.sessions.err.notParty'
  if (code === 'bad_time') return 'l9.sessions.err.badTime'
  if (code === 'cannot_mark_missed') return 'l9.sessions.err.cannotMiss'
  if (code === 'note_too_long') return 'l9.sessions.err.noteTooLong'
  return 'l9.sessions.err.generic'
}

/** A missed session can only be marked just after it was due, so the button follows that rule. */
export function canOfferMissed(session: SessionView, now: number, windowMs: number): boolean {
  return session.state === 'scheduled' && now >= session.endsAt && now - session.endsAt <= windowMs
}

function whenLabel(ms: number, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ')
  }
}

export function SessionRow({
  session,
  t,
  locale,
  busy,
  onConfirm,
  onMissed,
  onNote,
  onEnd,
  children,
}: {
  session: SessionView
  t: Translator
  locale: string
  busy: boolean
  onConfirm: (id: string) => void
  onMissed: (id: string) => void
  onNote: (id: string, text: string, shared: boolean) => void
  onEnd: (id: string, forSafeguarding: boolean) => void
  /** The notes and follow-ups for this session, drawn under its actions. */
  children?: React.ReactNode
}) {
  const [text, setText] = useState('')
  const [shared, setShared] = useState(false)
  return (
    <li
      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="session-row"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {session.role === 'tutor'
              ? t.t('l9.sessions.asTutor', { other: session.other })
              : t.t('l9.sessions.asLearner', { other: session.other })}
          </p>
          <p className="text-xs text-faint">
            {session.course}
            {session.topic ? ` · ${session.topic}` : ''}
          </p>
          <p className="text-xs text-faint">
            {whenLabel(session.startsAt, locale)} - {whenLabel(session.endsAt, locale)}
          </p>
        </div>
        <span className="text-xs text-faint">{t.t(`l9.sessions.state.${session.state}`)}</span>
        {session.cancelledBy === 'tutor' ? (
          <span className="text-xs text-faint" data-testid="session-cancelled-by-tutor">
            {t.t('l9.sessions.cancelledByTutor')}
          </span>
        ) : null}
      </div>
      {session.reportFiled ? (
        <p className="text-xs text-faint">{t.t('l9.sessions.reportFiled')}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {session.state === 'scheduled' ? (
          <Button type="button" disabled={busy} onClick={() => onConfirm(session.id)}>
            {t.t('l9.sessions.confirm')}
          </Button>
        ) : null}
        {canOfferMissed(session, Date.now(), MISSED_WINDOW_MS) ? (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => onMissed(session.id)}
          >
            {t.t('l9.sessions.missed')}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() => onEnd(session.id, false)}
        >
          {t.t('l9.sessions.end')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() => onEnd(session.id, true)}
        >
          {t.t('l9.sessions.endSafeguarding')}
        </Button>
      </div>
      <div className="space-y-1">
        <label className="block space-y-1 text-xs text-faint">
          {t.t('l9.sessions.note')}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            placeholder={t.t('l9.sessions.notePlaceholder')}
            className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
          />
        </label>
        <label className="flex items-center gap-2 text-xs text-faint py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
          {t.t('l9.sessions.share')}
        </label>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => onNote(session.id, text, shared)}
        >
          {t.t('l9.sessions.saveNote')}
        </Button>
      </div>
      {children}
    </li>
  )
}

export function TutorSessionsPanel({ locale: requestedLocale }: { locale?: string }) {
  const t = useAppTranslator(requestedLocale)
  const locale = t.locale
  const [rows, setRows] = useState<SessionView[] | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [ratings, setRatings] = useState<{
    tutor: RatingAggregateView | null
    learner: RatingAggregateView | null
  } | null>(null)
  const [ratingsError, setRatingsError] = useState<unknown>(null)

  // The ratings are their own read, so the retry can repeat exactly that read instead of the
  // sessions beside it.
  const loadRatings = useCallback(async () => {
    try {
      const agg = await apiGet<{
        tutor: RatingAggregateView | null
        learner: RatingAggregateView | null
      }>(`/api/social/tutor-sessions?ratings=1`)
      setRatings({ tutor: agg.tutor ?? null, learner: agg.learner ?? null })
      setRatingsError(null)
    } catch (e) {
      // The aggregates stay best effort, but "no ratings" is not what a failed read found: the
      // sessions are still shown, and the line says which read did not come back.
      setRatings(null)
      setRatingsError(e)
    }
  }, [])

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ sessions: SessionView[] }>(`/api/social/tutor-sessions`)
      setRows(res.sessions)
      setState('ok')
      // The aggregates are best effort: a failed read leaves them out, never the sessions.
      await loadRatings()
    } catch {
      setState('error')
    }
  }, [loadRatings])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const act = async (body: Record<string, unknown>, message?: string) => {
    setBusy(true)
    try {
      await apiSend('/api/social/tutor-sessions', 'POST', { ...body })
      if (message) setNote(t.t(message))
      await load()
    } catch (e) {
      setNote(t.t(sessionErrorKey((e as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.sessions.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.sessions.intro')}</p>
      </div>
      <div className="space-y-1">
        <StatementList locale={locale} />
      </div>
      {!ratings && ratingsError ? (
        <LocalizedLoadFailure
          error={ratingsError}
          what={t.t('failure.what.ratings')}
          onRetry={() => void loadRatings()}
        />
      ) : null}
      {ratings?.tutor || ratings?.learner ? (
        <div className="space-y-1" data-testid="session-ratings">
          {ratings.tutor ? (
            <div>
              <p className="text-xs font-medium">{t.t('l9.ratings.asTutor')}</p>
              <RatingSummary aggregate={ratings.tutor} locale={locale} />
            </div>
          ) : null}
          {ratings.learner ? (
            <div>
              <p className="text-xs font-medium">{t.t('l9.ratings.asLearner')}</p>
              <RatingSummary aggregate={ratings.learner} locale={locale} />
            </div>
          ) : null}
        </div>
      ) : null}
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.sessions.loading')}
        </p>
      ) : state === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.sessions.error')}
        </p>
      ) : rows && rows.length === 0 ? (
        <p className="text-sm text-faint">{t.t('l9.sessions.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {(rows ?? []).map((s) => (
            <SessionRow
              key={s.id}
              session={s}
              t={t}
              locale={locale}
              busy={busy}
              onConfirm={(id) =>
                void act({ action: 'confirm', sessionId: id }, 'l9.sessions.confirmed')
              }
              onMissed={(id) =>
                void act({ action: 'missed', sessionId: id }, 'l9.sessions.missedDone')
              }
              onNote={(id, text, shared) =>
                void act({ action: 'note', sessionId: id, text, shared }, 'l9.sessions.noteSaved')
              }
              onEnd={(id, forSafeguarding) =>
                void act({ action: 'end', sessionId: id, forSafeguarding }, 'l9.sessions.ended')
              }
            >
              <TutorNotesPanel sessionId={s.id} role={s.role} locale={locale} />
            </SessionRow>
          ))}
        </ul>
      )}
    </Panel>
  )
}
