'use client'

/**
 * /study-session/timer (spec 18, PLN-131 and PLN-132). A work and break timer for a study session.
 *
 * The timer itself is the pure core state machine (`session-timer/breaks.ts`): this page only feeds
 * it elapsed time once a second and shows what it says, so no server call happens per tick. The
 * server hears about a session twice: when it starts (POST /api/study-sessions) and when it ends
 * (POST /api/study-sessions/[id]/end with the tracked work minutes, never break time).
 *
 * The presets (work minutes, break minutes) are kept in this component and sent with the start. A
 * work interval cannot be skipped, a break can. Leaving the tab pauses the timer and coming back
 * resumes it (rule 7). The list below shows today's sessions with the total and the corrected
 * minutes, read from GET /api/study-sessions. Editing or deleting a past session through the
 * correction routes has no screen yet.
 *
 * A reload loses the timer but not the session: the row stays open on the server. When today's list
 * carries an open session, this page shows that session instead of the start form, so a second start
 * cannot orphan the first (page audit #2519). Resuming keeps the same row and counts only the time
 * this page times from then on; the minutes before the reload were never tracked and are not
 * invented.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleStop, Pause, Play, SkipForward, Square } from 'lucide-react'
import {
  BREAK_LIMITS,
  DEFAULT_BREAK_SETTINGS,
  initialTimer,
  remainingMs,
  stepTimer,
  type TimerState,
} from '@learning-hub/core/session-timer/breaks'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { MotionSurface } from '@/motion'
import { Button, Callout, EmptyState, PageHeader, TextField } from '@/ui'
import { findOpenSession, startClock } from '@/lib/study-timer-open'
import { useAppTranslator } from '@/lib/use-app-translator'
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
  const { t, dir } = useAppTranslator(locale)
  const qc = useQueryClient()

  const [work, setWork] = useState(String(DEFAULT_BREAK_SETTINGS.workMinutes))
  const [brk, setBrk] = useState(String(DEFAULT_BREAK_SETTINGS.breakMinutes))
  const [timer, setTimer] = useState<TimerState | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const lastTick = useRef<number>(0)

  const range = useMemo(() => todayRange(), [])
  const sessionsQuery = useQuery({
    queryKey: ['study-sessions', range.from],
    queryFn: () =>
      apiGet<SessionsResponse>(
        `/api/study-sessions?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`,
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

  const sessions = sessionsQuery.data
  const paused = timer?.pausedPhase != null
  const openSession = useMemo(() => findOpenSession(sessions?.sessions ?? []), [sessions])

  // Adopt the session that is already open instead of starting a second one. The timer starts at
  // zero because the time before the reload was never timed by this page.
  const resumeOpen = () => {
    if (!openSession) return
    setSessionId(openSession.id)
    lastTick.current = Date.now()
    setTimer(
      initialTimer({
        workMinutes: clamp(Number(work), BREAK_LIMITS.minWork, BREAK_LIMITS.maxWork),
        breakMinutes: clamp(Number(brk), BREAK_LIMITS.minBreak, BREAK_LIMITS.maxBreak),
      }),
    )
    setError(null)
  }

  return (
    <MotionSurface id="study.timer" as="div" className="mx-auto max-w-2xl space-y-4 p-4">
      <div dir={dir} className="space-y-4">
        <PageHeader title={t('l6.studyTimer.title')} subtitle={t('l6.studyTimer.subtitle')} />

        {error && <Callout tone="danger">{error}</Callout>}

        {timer === null ? (
          openSession ? (
            <section data-testid="open-session" className={`space-y-3 p-4 ${GLASS}`}>
              <h2 className="text-base font-semibold">{t('l6.studyTimer.openTitle')}</h2>
              <p className="text-sm text-tertiary">
                {t('l6.studyTimer.openBody', { time: startClock(openSession.startedAt, locale) })}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" onClick={resumeOpen}>
                  <Play className="h-4 w-4" aria-hidden /> {t('l6.studyTimer.resumeOpen')}
                </Button>
                <Button
                  variant="ghost"
                  type="button"
                  disabled={end.isPending}
                  onClick={() => end.mutate({ id: openSession.id, workMinutes: 0, intervalCount: 0 })}
                >
                  <CircleStop className="h-4 w-4" aria-hidden /> {t('l6.studyTimer.endOpen')}
                </Button>
              </div>
            </section>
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
              <TextField
                label={t('l6.studyTimer.breakField')}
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
          ) : sessions.sessions.length === 0 ? (
            <EmptyState title={t('l6.studyTimer.todayEmpty')} />
          ) : (
            <div data-testid="sessions-today" className="space-y-2">
              <p className="text-sm">
                {t('l6.studyTimer.total', { n: sessions.totalMinutes })}
                {sessions.correctedMinutes > 0 &&
                  ` ${t('l6.studyTimer.corrected', { n: sessions.correctedMinutes })}`}
              </p>
              <ul className="m-0 list-none space-y-2 p-0">
                {sessions.sessions.map((s) => (
                  <li key={s.id} className={`flex items-center gap-2 p-3 text-sm ${GLASS}`}>
                    <span className="flex-1" dir="ltr">
                      {new Date(s.startedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span>
                      {s.endedAt === null
                        ? t('l6.studyTimer.openRow')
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
