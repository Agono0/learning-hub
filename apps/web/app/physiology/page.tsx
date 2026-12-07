'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, BedDouble, Coffee, Dumbbell, Gauge, Sun, Wind } from 'lucide-react'
import { dayKey } from '@learning-hub/core/src/streaks'
import { AROUSAL_UNRATED_ADVICE, SHORT_SLEEP_MAX_H } from '@learning-hub/core/src/physio'
import { useConfirm } from '@/components/ui/use-confirm'
import { apiGet, apiSend } from '@/lib/transport'
import { PageHeader } from '@/ui'
import { CardiacCoherenceHUD } from '@/ui/CardiacCoherenceHUD'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { BreathingCoherenceStudio } from '@/components/BreathingCoherenceStudio'
import { CircadianAlertnessStudio } from '@/components/CircadianAlertnessStudio'
import { KeyMetricRow } from '@/components/ui/key-metric-row'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { MotionSurface } from '@/motion'
import { writeFailureText } from '@/lib/write-failure'
import { localizedFailureText } from '@/lib/localized-failure'
import { formatAppDate } from '@/lib/format'
import { motionOK } from '@/lib/motion'
import { usePrimingRecord } from '@/lib/use-priming-record'

interface PhysioLog {
  id: number
  date: string
  sleepHours: number | null
  sleepQuality: number | null
  exerciseMinutes: number | null
  exerciseHoursAfterLearning: number | null
  caffeineCutoffHour: number | null
  arousal: number | null
  notes: string | null
}

interface PhysioResponse {
  history: PhysioLog[]
  insights: {
    sleep: {
      shortSleepMean: number | null
      restMean: number | null
      deltaPct: number | null
      nShort: number
      nRest: number
      insight: string
    }
    exercise: { hoursAfterLearning: number | null; nudge: string }
    caffeine: { cutoffHour: number }
    arousal: { value: number | null; zone: string; advice: string }
  }
  bedtimeHour: number
}

/** History rows shown at first, and how many each "Show older" adds. */
const PAGE_ROWS = 14

/** One recorded priming session, as `/api/physio/priming` returns it. */
interface PrimingSessionRow {
  id: string
  protocol: string
  startedAt: string
  endedAt: string
  localDate: string
  plannedSeconds: number
  practicedSeconds: number
  completedCycles: number
  taps: number
  source: string
}

interface PrimingResponse {
  sessions: PrimingSessionRow[]
  summary: {
    sessions: number
    pacedSeconds: number
    pacedMinutes: number
    cycles: number
    lastEndedAt: string | null
    lastProtocol: string | null
    todayCount: number
  }
}

const numOrEmpty = (v: string): number | null => (v.trim() === '' ? null : Number(v))

/** The person's own calendar day, from the device clock (not the UTC day). */
const localToday = (): string => dayKey(new Date(), new Date().getTimezoneOffset())

/** One-line reason from a failed save or delete, falling back to a plain message. */
const failureText = (err: unknown): string => {
  const detail = (err as { detail?: Array<{ message?: string }> } | null)?.detail
  const first = Array.isArray(detail) ? detail[0]?.message : undefined
  if (first) return first
  return writeFailureText(err, 'failure.what.change')
}

export default function PhysiologyPage() {
  const { t, has } = useAppTranslator()
  const qc = useQueryClient()
  const router = useRouter()
  const [activeView, setActiveView] = useState<'circadian' | 'coherence' | 'log'>('circadian')
  // Deep link from Focus Time (`/physiology?view=coherence`): the pre-study pacer used to be
  // three taps deep behind a collapsed sidebar group. Read after mount so the server render and
  // the first client render still agree.
  useEffect(() => {
    const view = new URLSearchParams(window.location.search).get('view')
    if (view === 'coherence' || view === 'log') setActiveView(view)
  }, [])
  // The studio is the page's own surface; the HUD's "open studio" action scrolls to it.
  const studioRef = useRef<HTMLDivElement | null>(null)
  // Whether the pacer is actually running. The studio reports it, and the HUD's "pacer active"
  // state and its "adjust pacer" action follow the session rather than the tab being open.
  const [breathingActive, setBreathingActive] = useState(false)

  // The studio's completion handler writes a finished session through this hook, and the banner
  // inside the studio says whether the write landed.
  const primingRecord = usePrimingRecord('physiology')
  // The sessions it wrote, read back. This panel is what makes a priming session visible after it is
  // over: without it the studio could record and nobody would ever see the result.
  const priming = useQuery({
    queryKey: ['priming'],
    queryFn: () =>
      apiGet<PrimingResponse>(
        `/api/physio/priming?limit=20&tzOffset=${new Date().getTimezoneOffset()}`,
      ),
  })

  /** The HUD's "open studio" action: bring the page's own studio into view and focus its start. */
  const focusStudio = useCallback(() => {
    const el = studioRef.current
    if (!el) return
    el.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' })
    const begin = el.querySelector<HTMLButtonElement>('button')
    window.setTimeout(() => begin?.focus(), 350)
  }, [])

  const [form, setForm] = useState({
    sleepHours: '',
    sleepQuality: '',
    exerciseMinutes: '',
    exerciseHoursAfterLearning: '',
    caffeineCutoffHour: '',
    arousal: '',
    notes: '',
  })
  const [savedMsg, setSavedMsg] = useState<string | null>(null)
  const { ask, confirmDialog } = useConfirm()
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [shown, setShown] = useState(PAGE_ROWS)
  const data = useQuery({
    queryKey: ['physio', shown],
    // Ask for one row more than shown, so a full page tells us whether older rows exist.
    queryFn: () => apiGet<PhysioResponse>(`/api/physio?history=${Math.max(shown + 1, 120)}`),
  })

  const save = useMutation({
    mutationFn: () =>
      apiSend<{ created: boolean }>('/api/physio', 'POST', {
        date: localToday(),
        sleepHours: numOrEmpty(form.sleepHours),
        sleepQuality: numOrEmpty(form.sleepQuality),
        exerciseMinutes: numOrEmpty(form.exerciseMinutes),
        exerciseHoursAfterLearning: numOrEmpty(form.exerciseHoursAfterLearning),
        caffeineCutoffHour: numOrEmpty(form.caffeineCutoffHour),
        arousal: numOrEmpty(form.arousal),
        notes: form.notes,
        tzOffset: new Date().getTimezoneOffset(),
      }),
    onError: (err) => {
      setSavedMsg(null)
      setErrorMsg(failureText(err))
    },
    onSuccess: (res) => {
      setErrorMsg(null)
      setSavedMsg(res.created ? 'Logged' : 'Updated')
      setTimeout(() => setSavedMsg(null), 2500)
      void qc.invalidateQueries({ queryKey: ['physio'] })
    },
  })

  const remove = useMutation({
    mutationFn: (date: string) =>
      apiSend<{ deleted: boolean }>(`/api/physio?date=${encodeURIComponent(date)}`, 'DELETE'),
    onError: (err) => setErrorMsg(failureText(err)),
    onSuccess: () => {
      setErrorMsg(null)
      void qc.invalidateQueries({ queryKey: ['physio'] })
    },
  })

  const confirmDelete = async (date: string) => {
    const ok = await ask({
      title: `Delete the log for ${date}?`,
      description: 'This removes every number and the note saved for that day.',
      confirmLabel: 'Delete day',
      destructive: true,
    })
    if (ok) remove.mutate(date)
  }

  const i = data.data?.insights
  // A log that did not load must not read as "Loading…" forever or as "nothing logged".
  const failed = data.isError
  const waiting = failed
    ? localizedFailureText('load', data.error, t('s4.failure.what.physio'), t)
    : 'Loading…'
  const lastCutoff = data.data?.history.find(
    (h) => h.caffeineCutoffHour != null,
  )?.caffeineCutoffHour

  // GSAP reveal (per-page motion mandate): the view switcher's buttons rise in
  // on scroll — motionOK-gated; SSR/tests keep the static content.
  const switcherRef = useGsapReveal<HTMLDivElement>()

  return (
    <MotionSurface id="physiology.page" as="div" className="min-w-0 space-y-5">
      <PageHeader
        icon={<Activity className="h-6 w-6 text-indigo-400" />}
        title={t('physiology.page.title')}
        subtitle={t('physiology.page.subtitle')}
      />

      {/* A log that failed to load is not an empty log: every panel below would read
          "nothing logged yet" about data we never received. */}
      {data.isError ? (
        <LocalizedLoadFailure
          error={data.error}
          what={t('s4.failure.what.physio')}
          remedy={t('s4.failure.remedy.physiology')}
          onRetry={() => void data.refetch()}
        />
      ) : null}

      {/* View Mode Switcher */}
      <div
        ref={switcherRef}
        className="flex min-w-0 flex-wrap gap-2 border-b border-(--glass-border) pb-3"
      >
        <button
          type="button"
          onClick={() => setActiveView('circadian')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeView === 'circadian'
              ? 'bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)'
              : 'text-tertiary hover:bg-hub-accent/5 hover:text-body'
          }`}
        >
          <Sun className="h-4 w-4" />
          <span>{t('physiology.tab.circadian')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('coherence')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeView === 'coherence'
              ? 'bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)'
              : 'text-tertiary hover:bg-hub-accent/5 hover:text-body'
          }`}
        >
          <Wind className="h-4 w-4" />
          <span>{t('physiology.tab.coherence')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('log')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeView === 'log'
              ? 'bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)'
              : 'text-tertiary hover:bg-hub-accent/5 hover:text-body'
          }`}
        >
          <Activity className="h-4 w-4" />
          <span>{t('physiology.tab.log')}</span>
        </button>
      </div>

      {activeView === 'circadian' ? (
        <CircadianAlertnessStudio
          initialBedtime={data.data?.bedtimeHour ?? 23}
          onSyncWithPlanner={() => router.push('/planner')}
        />
      ) : activeView === 'coherence' ? (
        <div className="space-y-4">
          <CardiacCoherenceHUD onOpenStudio={focusStudio} isBreathingActive={breathingActive} />
          <div ref={studioRef}>
            <BreathingCoherenceStudio
              onNavigateToReview={() => router.push('/review')}
              onRunningChange={setBreathingActive}
              onSessionComplete={primingRecord.record}
              recordState={primingRecord.state}
            />
          </div>

          {/* What the pacer recorded. Counts and time only: minutes paced and cycles counted, never a
              reading of the body. The empty state says when a row is written, so nobody reads an
              empty list as "the pacer did nothing". */}
          <section className="panel space-y-3" aria-labelledby="priming-history-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id="priming-history-heading" className="label">
                {t('physiology.priming.title')}
              </p>
              {priming.data && priming.data.summary.sessions > 0 ? (
                <span className="text-xs text-tertiary">
                  {t('physiology.priming.summary', {
                    sessions: priming.data.summary.sessions,
                    minutes: priming.data.summary.pacedMinutes,
                  })}
                </span>
              ) : null}
            </div>
            {priming.isError ? (
              <p role="alert" className="text-xs text-rose-700 dark:text-rose-400">
                {t('physiology.priming.failed')}
              </p>
            ) : !priming.data ? (
              <p className="text-xs text-tertiary">{t('physiology.priming.loading')}</p>
            ) : priming.data.sessions.length === 0 ? (
              <p className="text-xs text-tertiary">{t('physiology.priming.empty')}</p>
            ) : (
              <ul className="space-y-1.5">
                {priming.data.sessions.map((session) => (
                  <li
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-(--glass-border) px-3 py-2 text-xs"
                  >
                    <span className="text-body">
                      {t(`s61.coherence.protocol.${session.protocol}`)}
                    </span>
                    <span className="text-tertiary">
                      {formatAppDate(new Date(session.endedAt), {
                        month: 'short',
                        day: 'numeric',
                      })}
                      {' · '}
                      {t('physiology.priming.row', {
                        minutes: Math.round(session.practicedSeconds / 60),
                        cycles: session.completedCycles,
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <>
          {/* daily log form */}
          <div className="panel space-y-3">
            <div className="flex items-center justify-between">
              <p className="label">{t('physiology.log.today')}</p>
              {savedMsg && (
                <span className="celebrate text-xs text-status-success-text">{savedMsg}</span>
              )}
            </div>
            <p className="text-xs text-tertiary">
              {/* The day is a formatted date in the reader's locale and numerals, not the ISO key
                  the API takes: an Arabic reader should not be handed 2026-12-06. */}
              {t('physiology.log.savingTo', {
                date: formatAppDate(new Date(`${localToday()}T12:00:00`), {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                }),
              })}
            </p>
            {errorMsg && (
              <p role="alert" className="text-xs text-rose-700 dark:text-rose-400">
                {errorMsg}
              </p>
            )}
            <div className="grid gap-2 sm:grid-cols-3">
              <label className="space-y-1">
                <span className="label flex items-center gap-1">
                  <BedDouble className="h-3 w-3" /> {t('physiology.log.f.sleep')}
                </span>
                <input
                  className="input"
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  value={form.sleepHours}
                  onChange={(e) => setForm({ ...form, sleepHours: e.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className="label">{t('physiology.log.f.quality')}</span>
                <input
                  className="input"
                  type="number"
                  min="1"
                  max="5"
                  value={form.sleepQuality}
                  onChange={(e) => setForm({ ...form, sleepQuality: e.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className="label flex items-center gap-1">
                  <Dumbbell className="h-3 w-3" /> {t('physiology.log.f.exercise')}
                </span>
                <input
                  className="input"
                  type="number"
                  min="0"
                  max="600"
                  value={form.exerciseMinutes}
                  onChange={(e) => setForm({ ...form, exerciseMinutes: e.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className="label">{t('physiology.log.f.exerciseTiming')}</span>
                <input
                  className="input"
                  type="number"
                  step="0.5"
                  min="0"
                  max="48"
                  value={form.exerciseHoursAfterLearning}
                  onChange={(e) => setForm({ ...form, exerciseHoursAfterLearning: e.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className="label flex items-center gap-1">
                  <Coffee className="h-3 w-3" /> {t('physiology.log.caffeineCutoff')}
                </span>
                <input
                  className="input"
                  type="number"
                  min="0"
                  max="23"
                  value={form.caffeineCutoffHour}
                  onChange={(e) => setForm({ ...form, caffeineCutoffHour: e.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className="label flex items-center gap-1">
                  <Gauge className="h-3 w-3" /> {t('physiology.log.f.arousal')}
                </span>
                <input
                  className="input"
                  type="number"
                  min="1"
                  max="10"
                  value={form.arousal}
                  onChange={(e) => setForm({ ...form, arousal: e.target.value })}
                />
              </label>
              <input
                className="input sm:col-span-3"
                placeholder={t('physiology.log.f.notes')}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <button className="btn" onClick={() => save.mutate()} disabled={save.isPending}>
              {t('physiology.log.save')}
            </button>
          </div>

          {/* insight cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="panel space-y-2">
              <p className="label">{t('physiology.log.card.sleep')}</p>
              {/* The server writes these sentences in English; dir="auto" is what keeps a full
                  stop at the end of the sentence instead of flipping it to the other side in an
                  Arabic page. */}
              <p className="text-sm text-body">
                <bdi dir="auto">{i?.sleep.insight ?? waiting}</bdi>
              </p>
              <KeyMetricRow
                columns={3}
                metrics={[
                  {
                    label: t('physiology.log.metric.shortDays', { hours: SHORT_SLEEP_MAX_H }),
                    value: String(i?.sleep.nShort ?? 0),
                  },
                  {
                    label: t('physiology.log.metric.restedDays'),
                    value: String(i?.sleep.nRest ?? 0),
                  },
                  {
                    label: t('physiology.log.metric.gap'),
                    // "18.0 pp" is a number and its unit: in an RTL card bidi puts the unit first
                    // ("pp 18.0") unless the pair is isolated LTR.
                    value:
                      i?.sleep.deltaPct != null ? (
                        <bdi dir="ltr">{`${Math.abs(i.sleep.deltaPct).toFixed(1)} pp`}</bdi>
                      ) : (
                        '—'
                      ),
                  },
                ]}
              />
            </div>
            <div className="panel space-y-2">
              <p className="label">{t('physiology.log.card.exercise')}</p>
              <p className="text-sm text-body">
                <bdi dir="auto">{i?.exercise.nudge ?? waiting}</bdi>
              </p>
              <p className="text-xs text-tertiary">
                {i?.exercise.hoursAfterLearning != null
                  ? t('physiology.log.lastLogged', { h: i.exercise.hoursAfterLearning })
                  : failed
                    ? '—'
                    : t('physiology.log.noExercise')}
              </p>
            </div>
            <div className="panel space-y-2">
              <p className="label">{t('physiology.log.card.caffeine')}</p>
              <p className="text-sm text-body">
                {lastCutoff != null
                  ? t('physiology.log.lastCutoff', {
                      time: `${String(lastCutoff).padStart(2, '0')}:00`,
                    })
                  : failed
                    ? '—'
                    : t('physiology.log.noCutoff')}
              </p>
              <p className="text-xs text-tertiary">{t('physiology.log.ownRecord')}</p>
            </div>
            <div className="panel space-y-2">
              <p className="label">{t('physiology.log.arousalZone')}</p>
              <p className="text-sm capitalize text-body">
                {/* A zone the catalog does not name yet keeps the value the API sent rather than
                    printing a key: a new zone should read as its own name, not as
                    "physiology.zone.x". */}
                {i?.arousal.zone && i.arousal.zone !== 'unrated'
                  ? has(`physiology.zone.${i.arousal.zone}`)
                    ? t(`physiology.zone.${i.arousal.zone}`)
                    : i.arousal.zone
                  : '—'}
                {i?.arousal.value != null
                  ? ` ${t('physiology.log.arousalValue', { value: i.arousal.value })}`
                  : ''}
              </p>
              <p className="text-xs text-tertiary">
                <bdi dir="auto">{i?.arousal.advice ?? AROUSAL_UNRATED_ADVICE}</bdi>
              </p>
            </div>
          </div>

          {/* history */}
          <div className="panel min-w-0 max-w-full">
            <p className="label mb-2">{t('physiology.log.history')}</p>
            {failed ? (
              <p className="text-sm text-tertiary">{waiting}</p>
            ) : data.isPending ? (
              <p className="text-sm text-tertiary">{t('physiology.log.loading')}</p>
            ) : (data.data?.history.length ?? 0) === 0 ? (
              <p className="text-sm text-tertiary">{t('physiology.log.empty')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="text-tertiary">
                    <tr>
                      <th className="py-1 pe-3">{t('physiology.log.col.date')}</th>
                      <th className="py-1 pe-3">{t('physiology.log.col.sleep')}</th>
                      <th className="py-1 pe-3">{t('physiology.log.col.quality')}</th>
                      <th className="py-1 pe-3">{t('physiology.log.col.exercise')}</th>
                      <th className="py-1 pe-3">{t('physiology.log.col.tplus')}</th>
                      <th className="py-1 pe-3">{t('physiology.log.col.arousal')}</th>
                      <th className="py-1 pe-3">{t('physiology.log.col.notes')}</th>
                      <th className="py-1">
                        <span className="sr-only">{t('physiology.log.col.actions')}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-secondary">
                    {data.data?.history.slice(0, shown).map((h) => (
                      <tr
                        key={h.id}
                        className="border-t border-neutral-200 dark:border-(--hub-border)"
                      >
                        <td className="py-1.5 pe-3">
                          {/* The stored value is a day key; the table shows it the way the
                              sentence above it is shown, in the reader's own numerals. */}
                          <bdi dir="ltr">
                            {formatAppDate(new Date(`${h.date}T12:00:00`), {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </bdi>
                        </td>
                        <td className="py-1.5 pe-3">{h.sleepHours ?? '—'}</td>
                        <td className="py-1.5 pe-3">{h.sleepQuality ?? '—'}</td>
                        <td className="py-1.5 pe-3">{h.exerciseMinutes ?? '—'}</td>
                        <td className="py-1.5 pe-3">
                          {h.exerciseHoursAfterLearning != null ? (
                            <bdi dir="ltr">{`+${h.exerciseHoursAfterLearning}h`}</bdi>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-1.5 pe-3">{h.arousal ?? '—'}</td>
                        <td className="py-1.5 pe-3 max-w-40 truncate">{h.notes ?? ''}</td>
                        <td className="py-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            className="text-xs text-rose-700 dark:text-rose-400 underline"
                            disabled={remove.isPending}
                            onClick={() => void confirmDelete(h.date)}
                          >
                            {t('physiology.log.deleteDay')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(data.data?.history.length ?? 0) > shown && (
                  <button
                    type="button"
                    className="btn-secondary mt-2 text-xs"
                    onClick={() => setShown((n) => n + PAGE_ROWS * 2)}
                  >
                    {t('physiology.log.showOlder')}
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
      {confirmDialog}
    </MotionSurface>
  )
}
