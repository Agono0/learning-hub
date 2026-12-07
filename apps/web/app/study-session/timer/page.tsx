'use client'

/**
 * /study-session/timer (spec 18, PLN-131 and PLN-132). A work and break timer for a study session.
 *
 * The timer itself is the pure core state machine (`session-timer/breaks.ts`): this page only feeds
 * it elapsed time once a second and shows what it says, so no server call happens per tick. The
 * server hears about a session twice: when it starts (POST /api/study-sessions) and when it ends
 * (POST /api/study-sessions/[id]/end with the tracked work minutes, never break time).
 *
 * A session that is still open on the server is picked back up on mount: a refresh, a closed tab or
 * a killed app used to leave the row open with no timer on screen, so the page offered a second
 * start on top of the first. The elapsed time is seeded up to one interval plus one break; past
 * that the page stops guessing and asks, because the alternative is crediting hours nobody studied.
 *
 * The presets (work minutes, break minutes) are kept in this component and sent with the start. A
 * work interval cannot be skipped, a break can. Leaving the tab pauses the timer and coming back
 * resumes it (rule 7). The list below shows today's sessions with the total and the corrected
 * minutes, read from GET /api/study-sessions. Editing or deleting a past session through the
 * correction routes has no screen yet.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pause, Play, SkipForward, Square } from 'lucide-react'
import {
  BREAK_LIMITS,
  DEFAULT_BREAK_SETTINGS,
  initialTimer,
  remainingMs,
  resumeStudyTimer,
  stepTimer,
  type TimerState,
} from '@learning-hub/core/session-timer/breaks'
import { formatDate, formatTime } from '@learning-hub/core/i18n'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { MotionSurface } from '@/motion'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { Button, Callout, EmptyState, PageHeader, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { trackEvent } from '@/lib/analytics'
import '../study-session-lane-catalogs'

/** The rounded glass surface the rest of the hub uses, with its dark-mode counterpart. */
const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

interface SessionRow {
  id: string
  startedAt: string
  endedAt: string | null
  minutes: number
  corrected: boolean
}
interface SessionsResponse {
  sessions: SessionRow[]
  totalMinutes: number
  correctedMinutes: number
}

/** Start of the person's local day and the start of the next one, as ISO instants. */
function todayRange(): { from: string; to: string } {
  const from = new Date()
  from.setHours(0, 0, 0, 0)
  const to = new Date(from)
  to.setDate(to.getDate() + 1)
  return { from: from.toISOString(), to: to.toISOString() }
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number.isFinite(n) ? n : min)))

/** mm:ss for the countdown. */
function clock(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function StudyTimerPage() {
  const locale = useStoredSetting<string>('language.locale')
  // Dates here go through the core formatters with the stored numeral preference, never through
  // `toLocaleString()` with no locale: that reads the device, which on an Arabic phone prints
  // Arabic-Indic digits on a screen whose every other number is Latin.
  const numerals = useStoredSetting<string>('language.numerals')
  const { t, dir } = useAppTranslator(locale)
  const qc = useQueryClient()

  const [work, setWork] = useState(String(DEFAULT_BREAK_SETTINGS.workMinutes))
  const [brk, setBrk] = useState(String(DEFAULT_BREAK_SETTINGS.breakMinutes))
  const [timer, setTimer] = useState<TimerState | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // A session left open on the server for longer than a timer may be trusted: the page shows it and
  // offers to end it rather than fast-forwarding it.
  const [openSession, setOpenSession] = useState<{
    id: string
    startedAt: string
    elapsedMs: number
  } | null>(null)
  const resumeChecked = useRef(false)
  const lastTick = useRef<number>(0)

  const range = useMemo(() => todayRange(), [])
  const sessionsQuery = useQuery({
    queryKey: ['study-sessions', range.from],
    queryFn: () =>
      apiGet<SessionsResponse>(
        `/api/study-sessions?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`,
      ),
  })

  // A session can be left open for days, and the today query above would never see it. This one
  // looks back a week for anything still open, so the still-open panel is reachable in the case it
  // exists for, not only for a session opened earlier today.
  const openRange = useMemo(() => {
    const from = new Date()
    from.setDate(from.getDate() - 7)
    from.setHours(0, 0, 0, 0)
    const to = new Date()
    to.setDate(to.getDate() + 1)
    return { from: from.toISOString(), to: to.toISOString() }
  }, [])
  const openQuery = useQuery({
    queryKey: ['study-sessions', 'open', openRange.from],
    queryFn: () =>
      apiGet<SessionsResponse>(
        `/api/study-sessions?from=${encodeURIComponent(openRange.from)}&to=${encodeURIComponent(openRange.to)}`,
      ),
  })

  const start = useMutation({
    mutationFn: () =>
      apiSend<{ session?: { id: string }; resume?: boolean; sessionId?: string }>(
        '/api/study-sessions',
        'POST',
        {
          workMinutes: clamp(Number(work), BREAK_LIMITS.minWork, BREAK_LIMITS.maxWork),
          breakMinutes: clamp(Number(brk), BREAK_LIMITS.minBreak, BREAK_LIMITS.maxBreak),
        },
      ),
    onSuccess: (r) => {
      void trackEvent('session.started', '/study-session/timer', { kind: 'timer' })
      setSessionId(r.session?.id ?? r.sessionId ?? null)
      lastTick.current = Date.now()
      setTimer(
        initialTimer({
          workMinutes: clamp(Number(work), BREAK_LIMITS.minWork, BREAK_LIMITS.maxWork),
          breakMinutes: clamp(Number(brk), BREAK_LIMITS.minBreak, BREAK_LIMITS.maxBreak),
        }),
      )
      setError(null)
    },
    onError: () => setError(t('l6.studyTimer.errStart')),
  })

  const end = useMutation({
    mutationFn: (input: { id: string; workMinutes: number; intervalCount: number }) =>
      apiSend(`/api/study-sessions/${input.id}/end`, 'POST', {
        workMinutes: input.workMinutes,
        cardsDone: 0,
        intervalCount: input.intervalCount,
      }),
    onSuccess: () => {
      setTimer(null)
      setSessionId(null)
      setError(null)
      void qc.invalidateQueries({ queryKey: ['study-sessions'] })
    },
    onError: () => setError(t('l6.studyTimer.errEnd')),
  })

  // One tick a second while a session runs. The elapsed time comes from the clock, not from
  // counting intervals, so a throttled tab does not lose time.
  const running = timer !== null
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      const now = Date.now()
      const ms = now - lastTick.current
      lastTick.current = now
      setTimer((s) => (s ? stepTimer(s, { type: 'tick', ms }).state : s))
    }, 1000)
    return () => window.clearInterval(id)
  }, [running])

  // Leaving the tab pauses the timer; coming back resumes it without counting the time away.
  useEffect(() => {
    if (!running) return
    const onVisibility = () => {
      const hidden = document.visibilityState === 'hidden'
      if (!hidden) lastTick.current = Date.now()
      setTimer((s) => (s ? stepTimer(s, { type: hidden ? 'background' : 'foreground' }).state : s))
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [running])

  // The row on the server is the truth. Pick an open session back up instead of showing the start
  // form, so a refresh cannot leave one session open and start a second one on top of it.
  useEffect(() => {
    if (resumeChecked.current || timer !== null || sessionId !== null) return
    const rows = openQuery.data?.sessions
    if (!rows) return
    const open = rows.find((s) => s.endedAt === null)
    if (!open) return
    resumeChecked.current = true
    const elapsedMs = Date.now() - new Date(open.startedAt).getTime()
    const seed = resumeStudyTimer(
      {
        workMinutes: clamp(Number(work), BREAK_LIMITS.minWork, BREAK_LIMITS.maxWork),
        breakMinutes: clamp(Number(brk), BREAK_LIMITS.minBreak, BREAK_LIMITS.maxBreak),
      },
      elapsedMs,
    )
    if (seed.resumable && seed.state) {
      lastTick.current = Date.now()
      setSessionId(open.id)
      setTimer(seed.state)
      return
    }
    setOpenSession({ id: open.id, startedAt: open.startedAt, elapsedMs: seed.elapsedMs })
  }, [openQuery.data, timer, sessionId, work, brk])

  // Ending a session the page never ran: no work minutes, because there is no timer to have counted
  // any. It closes the row so the day's list and the next start are honest about it.
  const closeOpen = useMutation({
    mutationFn: (input: { id: string; thenStart: boolean }) =>
      apiSend(`/api/study-sessions/${input.id}/end`, 'POST', {
        workMinutes: 0,
        cardsDone: 0,
        intervalCount: 0,
      }),
    onSuccess: (_r, input) => {
      setOpenSession(null)
      setSessionId(null)
      setError(null)
      void qc.invalidateQueries({ queryKey: ['study-sessions'] })
      if (input.thenStart) start.mutate()
    },
    onError: () => setError(t('l6.studyTimer.errEnd')),
  })

  const sessions = sessionsQuery.data
  const paused = timer?.pausedPhase != null

  /**
   * When the session was opened: a clock time when that was today, a date and a clock time when it
   * was not, because "opened at 05:45 and open for 3 days" reads as a contradiction.
   */
  const startedWhen = (iso: string) => {
    const at = new Date(iso)
    const sameDay = at.toDateString() === new Date().toDateString()
    const clock = formatTime(at, locale, { hour: '2-digit', minute: '2-digit' }, numerals)
    if (sameDay) return clock
    return `${formatDate(at, locale, { month: 'short', day: 'numeric' }, numerals)} ${clock}`
  }

  /** How long a session has been open, in the coarsest unit that still reads true. */
  // The start form waits for this read: a session may already be open, and a form offered before
  // the answer is a second session on top of a running one.
  const openReadFailed = openQuery.isError

  const openFor = (ms: number) => {
    const minutes = Math.max(1, Math.round(ms / 60_000))
    if (minutes < 60) return t('l6.studyTimer.openFor.minutes', { n: minutes })
    const hours = Math.round(minutes / 60)
    if (hours < 48) return t('l6.studyTimer.openFor.hours', { n: hours })
    return t('l6.studyTimer.openFor.days', { n: Math.round(hours / 24) })
  }

  return (
    <MotionSurface id="study.timer" as="div" className="mx-auto max-w-2xl space-y-4 p-4">
      <div dir={dir} className="space-y-4">
        <PageHeader title={t('l6.studyTimer.title')} subtitle={t('l6.studyTimer.subtitle')} />

        {error && <Callout tone="danger">{error}</Callout>}

        {openSession ? (
          <section data-testid="open-session" className={`space-y-3 p-4 ${GLASS}`}>
            <p className="text-sm font-semibold">{t('l6.studyTimer.stillOpen.title')}</p>
            <p className="text-sm text-secondary">
              {t('l6.studyTimer.stillOpen.body', {
                when: startedWhen(openSession.startedAt),
                duration: openFor(openSession.elapsedMs),
              })}
            </p>
            <p className="text-xs text-tertiary">{t('l6.studyTimer.stillOpen.endNote')}</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                disabled={closeOpen.isPending}
                onClick={() => closeOpen.mutate({ id: openSession.id, thenStart: false })}
              >
                <Square className="h-4 w-4" aria-hidden /> {t('l6.studyTimer.stillOpen.end')}
              </Button>
              <Button
                variant="ghost"
                type="button"
                disabled={closeOpen.isPending}
                onClick={() => closeOpen.mutate({ id: openSession.id, thenStart: true })}
              >
                <Play className="h-4 w-4" aria-hidden /> {t('l6.studyTimer.stillOpen.fresh')}
              </Button>
            </div>
          </section>
        ) : timer === null ? (
          // Nothing that starts a session is offered before the read that says whether one is
          // already open has answered: a failed read here is a second session on top of a running
          // one, and a pending one is the same bet made earlier.
          openReadFailed ? (
            <LocalizedLoadFailure
              error={openQuery.error}
              what={t('failure.what.studySessions')}
              onRetry={() => void openQuery.refetch()}
            />
          ) : openQuery.isPending ? (
            <div aria-busy="true" className={`h-28 ${GLASS}`} />
          ) : (
            <form
              className={`space-y-3 p-4 ${GLASS}`}
              onSubmit={(e) => {
                e.preventDefault()
                start.mutate()
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label={t('l6.studyTimer.workField')}
                  type="number"
                  inputMode="numeric"
                  min={BREAK_LIMITS.minWork}
                  max={BREAK_LIMITS.maxWork}
                  value={work}
                  onChange={(e) => setWork(e.target.value)}
                />
                {/* The field is not dead weight: it sets the length of every break the timer runs.
                  What it does not do is travel with the session — `study_sessions` has no break
                  column — so the finished row cannot say what rhythm it was run at. Saying that
                  here is the honest interim, until the record carries it (#2698). */}
                <TextField
                  label={t('l6.studyTimer.breakField')}
                  hint={t('l6.studyTimer.breakHelp')}
                  type="number"
                  inputMode="numeric"
                  min={BREAK_LIMITS.minBreak}
                  max={BREAK_LIMITS.maxBreak}
                  value={brk}
                  onChange={(e) => setBrk(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={start.isPending}>
                <Play className="h-4 w-4" aria-hidden /> {t('l6.studyTimer.start')}
              </Button>
            </form>
          )
        ) : (
          <section data-testid="timer-bar" className={`space-y-3 p-4 ${GLASS}`}>
            <p className="text-sm text-tertiary" role="status">
              {paused
                ? t('l6.studyTimer.paused')
                : timer.phase === 'work'
                  ? timer.breakDue
                    ? t('l6.studyTimer.breakWaits')
                    : t('l6.studyTimer.work')
                  : timer.longBreak
                    ? t('l6.studyTimer.longBreak')
                    : t('l6.studyTimer.break')}
            </p>
            <p className="text-4xl font-semibold tabular-nums" dir="ltr">
              {clock(remainingMs(timer))}
            </p>
            <p className="text-xs text-tertiary">
              {t('l6.studyTimer.intervals', { n: timer.intervalCount })}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {timer.phase === 'break' && (
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() =>
                    setTimer((s) => (s ? stepTimer(s, { type: 'skip-break' }).state : s))
                  }
                >
                  <SkipForward className="h-4 w-4" aria-hidden /> {t('l6.studyTimer.skipBreak')}
                </Button>
              )}
              <Button
                type="button"
                disabled={end.isPending || sessionId === null}
                onClick={() =>
                  sessionId &&
                  end.mutate({
                    id: sessionId,
                    workMinutes: Math.round(timer.workMs / 60_000),
                    intervalCount: timer.intervalCount,
                  })
                }
              >
                <Square className="h-4 w-4" aria-hidden /> {t('l6.studyTimer.end')}
              </Button>
              {paused && <Pause className="h-4 w-4 text-tertiary" aria-hidden />}
            </div>
          </section>
        )}

        <section className="space-y-3" aria-labelledby="today-h">
          <h2 id="today-h" className="text-base font-semibold">
            {t('l6.studyTimer.todayTitle')}
          </h2>
          {sessionsQuery.isLoading ? (
            <p role="status" className="text-sm text-tertiary">
              {t('l6.studyTimer.loading')}
            </p>
          ) : sessionsQuery.isError || !sessions ? (
            <Callout tone="danger">
              <span>{t('l6.studyTimer.loadError')}</span>{' '}
              <Button variant="ghost" type="button" onClick={() => void sessionsQuery.refetch()}>
                {t('l6.studyTimer.retry')}
              </Button>
            </Callout>
          ) : (sessions?.sessions?.length ?? 0) === 0 ? (
            <EmptyState title={t('l6.studyTimer.todayEmpty')} />
          ) : (
            <div data-testid="sessions-today" className="space-y-2">
              <p className="text-sm">
                {t('l6.studyTimer.total', { n: sessions.totalMinutes })}
                {sessions.correctedMinutes > 0 &&
                  ` ${t('l6.studyTimer.corrected', { n: sessions.correctedMinutes })}`}
              </p>
              <ul className="m-0 list-none space-y-2 p-0">
                {(sessions?.sessions ?? []).map((s) => (
                  <li key={s.id} className={`flex items-center gap-2 p-3 text-sm ${GLASS}`}>
                    <span className="flex-1" dir="ltr">
                      {new Date(s.startedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span>
                      {s.endedAt === null
                        ? t('l6.studyTimer.stillOpen.row')
                        : t('l6.studyTimer.minutes', { n: s.minutes })}
                    </span>
                    {s.corrected && (
                      <span className="text-xs text-tertiary">{t('l6.studyTimer.edited')}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </MotionSurface>
  )
}
