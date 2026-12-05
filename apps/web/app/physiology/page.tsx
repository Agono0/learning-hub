'use client'

import { useCallback, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, BedDouble, Coffee, Dumbbell, Gauge, Sun, Wind } from 'lucide-react'
import { dayKey } from '@learning-hub/core/src/streaks'
import { AROUSAL_UNRATED_ADVICE } from '@learning-hub/core/src/physio'
import { useConfirm } from '@/components/ui/use-confirm'
import { apiGet, apiSend } from '@/lib/transport'
import { CardiacCoherenceHUD, PageHeader } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  BreathingCoherenceStudio,
  type CompletedPrimingSession,
} from '@/components/BreathingCoherenceStudio'
import type { HrvMetrics } from '@learning-hub/core/coherence'
import { CircadianAlertnessStudio } from '@/components/CircadianAlertnessStudio'
import { KeyMetricRow } from '@/components/ui/key-metric-row'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { MotionSurface } from '@/motion'
import { writeFailureText } from '@/lib/write-failure'
import { localizedFailureText } from '@/lib/localized-failure'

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

const numOrEmpty = (v: string): number | null => (v.trim() === '' ? null : Number(v))

/** The person's own calendar day, from the device clock (not the UTC day). */
const localToday = (): string => dayKey(new Date(), new Date().getTimezoneOffset())

/** One-line reason from a failed save or delete, falling back to a plain message. */
const failureText = (err: unknown): string => {
  const detail = (err as { detail?: Array<{ message?: string }> } | null)?.detail
  const first = Array.isArray(detail) ? detail[0]?.message : undefined
  if (first) return first
  return writeFailureText(err, 'that change')
}

export default function PhysiologyPage() {
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  const router = useRouter()
  const [activeView, setActiveView] = useState<'circadian' | 'coherence' | 'log'>('circadian')
  // The studio is the page's own surface, and its finished sessions are stored: a priming that
  // saves silently and shows nothing is indistinguishable from one that was thrown away.
  const studioRef = useRef<HTMLDivElement | null>(null)
  const primingStartedAtRef = useRef<string | null>(null)
  const [primingState, setPrimingState] = useState<
    | { status: 'idle' }
    | { status: 'saving' }
    | { status: 'saved'; readiness: number }
    | { status: 'failed'; message: string }
  >({ status: 'idle' })
  const priming = useQuery({
    queryKey: ['coherence-priming'],
    queryFn: () =>
      apiGet<{
        total: number
        last: { completedAt: string; cognitiveReadinessScore: number } | null
      }>('/api/coherence/priming?limit=5'),
  })

  /** The HUD's "open studio" action: bring the page's own studio into view and focus its start. */
  const focusStudio = useCallback(() => {
    const el = studioRef.current
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const begin = el.querySelector<HTMLButtonElement>('button')
    window.setTimeout(() => begin?.focus(), 350)
  }, [])

  const savePriming = useCallback(
    async (metrics: HrvMetrics, session: CompletedPrimingSession) => {
      setPrimingState({ status: 'saving' })
      const startedAt = primingStartedAtRef.current ?? new Date().toISOString()
      try {
        await apiSend('/api/coherence/priming', 'POST', {
          protocol: session.protocol,
          startedAt,
          completedAt: new Date().toISOString(),
          durationSeconds: session.durationSeconds,
          source: 'physiology',
          metrics: {
            meanIbiMs: metrics.meanIbiMs,
            heartRateBpm: metrics.heartRateBpm,
            rmssd: metrics.rmssd,
            sdnn: metrics.sdnn,
            pnn50: metrics.pnn50,
            coherenceRatio: metrics.coherenceRatio,
            coherenceTier: metrics.coherenceTier,
            autonomicState: metrics.autonomicState,
            cognitiveReadinessScore: metrics.cognitiveReadinessScore,
          },
        })
        setPrimingState({ status: 'saved', readiness: metrics.cognitiveReadinessScore })
        void qc.invalidateQueries({ queryKey: ['coherence-priming'] })
      } catch (err) {
        setPrimingState({ status: 'failed', message: failureText(err) })
      }
    },
    [qc],
  )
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
        title="Physiology & Autonomic Resonance"
        subtitle="Cardiac coherence, 0.1 Hz baroreflex breathing, sleep, and physiological readiness."
      />

      {/* A log that failed to load is not an empty log: every panel below would read
          "nothing logged yet" about data we never received. */}
      {data.isError ? (
        <LocalizedLoadFailure
          error={data.error}
          what={t('s4.failure.what.physio')}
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
          <span>Circadian & Cognitive Peaks</span>
        </button>

        <button
          type="button"
          onClick={() => {
            primingStartedAtRef.current = new Date().toISOString()
            setActiveView('coherence')
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeView === 'coherence'
              ? 'bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)'
              : 'text-tertiary hover:bg-hub-accent/5 hover:text-body'
          }`}
        >
          <Wind className="h-4 w-4" />
          <span>Coherence & Pacer Studio</span>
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
          <span>Daily Log & Correlations</span>
        </button>
      </div>

      {activeView === 'circadian' ? (
        <CircadianAlertnessStudio
          initialBedtime={data.data?.bedtimeHour ?? 23}
          onSyncWithPlanner={() => router.push('/planner')}
        />
      ) : activeView === 'coherence' ? (
        <div className="space-y-4">
          <CardiacCoherenceHUD onOpenStudio={focusStudio} isBreathingActive={true} />
          <p className="text-xs text-tertiary" role="status">
            {priming.data && priming.data.total > 0 && priming.data.last
              ? `Priming sessions recorded: ${priming.data.total}. Last one ${new Date(
                  priming.data.last.completedAt,
                ).toLocaleString()} at ${priming.data.last.cognitiveReadinessScore}/100 readiness, derived from that session's inter-beat intervals.`
              : 'No priming sessions recorded yet. A finished session is stored here, not thrown away.'}
          </p>
          <div ref={studioRef}>
            <BreathingCoherenceStudio
              onNavigateToReview={() => router.push('/review')}
              onCompleteSession={(metrics, session) => void savePriming(metrics, session)}
            />
          </div>
          {primingState.status === 'saved' && (
            <p className="text-xs text-status-success-text" role="status">
              Priming saved. Readiness from this session: {primingState.readiness}/100.
            </p>
          )}
          {primingState.status === 'saving' && (
            <p className="text-xs text-tertiary" role="status">
              Saving this priming session…
            </p>
          )}
          {primingState.status === 'failed' && (
            <p className="text-xs text-rose-700 dark:text-rose-400" role="alert">
              The priming session did not save: {primingState.message}
            </p>
          )}
        </div>
      ) : (
        <>
          {/* daily log form */}
          <div className="panel space-y-3">
            <div className="flex items-center justify-between">
              <p className="label">Today&apos;s log</p>
              {savedMsg && (
                <span className="celebrate text-xs text-status-success-text">{savedMsg}</span>
              )}
            </div>
            <p className="text-xs text-tertiary">
              Saving to {localToday()}. These numbers are entered by you, not measured. A blank
              field keeps what was saved before.
            </p>
            {errorMsg && (
              <p role="alert" className="text-xs text-rose-700 dark:text-rose-400">
                {errorMsg}
              </p>
            )}
            <div className="grid gap-2 sm:grid-cols-3">
              <label className="space-y-1">
                <span className="label flex items-center gap-1">
                  <BedDouble className="h-3 w-3" /> sleep (h) · insights, sleep card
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
                <span className="label">sleep quality (1-5, 5 is best) · insights</span>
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
                  <Dumbbell className="h-3 w-3" /> exercise (min) · insights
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
                <span className="label">exercise, hours after learning · timing card</span>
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
                  <Coffee className="h-3 w-3" /> caffeine cutoff (0-23h) · stored only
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
                  <Gauge className="h-3 w-3" /> arousal (1-10) · zone card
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
                placeholder="Notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <button className="btn" onClick={() => save.mutate()} disabled={save.isPending}>
              Save log
            </button>
          </div>

          {/* insight cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="panel space-y-2">
              <p className="label">Sleep vs retention</p>
              <p className="text-sm text-body">{i?.sleep.insight ?? waiting}</p>
              <KeyMetricRow
                columns={3}
                metrics={[
                  { label: '<6h days', value: String(i?.sleep.nShort ?? 0) },
                  { label: 'Rested days', value: String(i?.sleep.nRest ?? 0) },
                  {
                    label: 'Retention gap',
                    value:
                      i?.sleep.deltaPct != null
                        ? `${Math.abs(i.sleep.deltaPct).toFixed(1)} pp`
                        : '—',
                  },
                ]}
              />
            </div>
            <div className="panel space-y-2">
              <p className="label">Exercise timing (van Dongen 2016)</p>
              <p className="text-sm text-body">{i?.exercise.nudge ?? waiting}</p>
              <p className="text-xs text-tertiary">
                {i?.exercise.hoursAfterLearning != null
                  ? `last logged: T+${i.exercise.hoursAfterLearning}h`
                  : failed
                    ? '—'
                    : 'no exercise logged yet'}
              </p>
            </div>
            <div className="panel space-y-2">
              <p className="label">Caffeine cutoff</p>
              <p className="text-sm text-body">
                {lastCutoff != null
                  ? `Last logged cutoff: ${String(lastCutoff).padStart(2, '0')}:00`
                  : failed
                    ? '—'
                    : 'No cutoff logged yet.'}
              </p>
              <p className="text-xs text-tertiary">
                Kept as your own record. The app does not advise on caffeine.
              </p>
            </div>
            <div className="panel space-y-2">
              <p className="label">Yerkes-Dodson zone</p>
              <p className="text-sm capitalize text-body">
                {i?.arousal.zone && i.arousal.zone !== 'unrated' ? i.arousal.zone : '—'}
                {i?.arousal.value != null ? ` (arousal ${i.arousal.value}/10)` : ''}
              </p>
              <p className="text-xs text-tertiary">{i?.arousal.advice ?? AROUSAL_UNRATED_ADVICE}</p>
            </div>
          </div>

          {/* history */}
          <div className="panel min-w-0 max-w-full">
            <p className="label mb-2">History</p>
            {failed ? (
              <p className="text-sm text-tertiary">{waiting}</p>
            ) : data.isPending ? (
              <p className="text-sm text-tertiary">Loading…</p>
            ) : (data.data?.history.length ?? 0) === 0 ? (
              <p className="text-sm text-tertiary">No logs yet — save today&apos;s numbers.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="text-tertiary">
                    <tr>
                      <th className="py-1 pe-3">date</th>
                      <th className="py-1 pe-3">sleep</th>
                      <th className="py-1 pe-3">quality</th>
                      <th className="py-1 pe-3">exercise</th>
                      <th className="py-1 pe-3">T+</th>
                      <th className="py-1 pe-3">arousal</th>
                      <th className="py-1 pe-3">notes</th>
                      <th className="py-1">
                        <span className="sr-only">actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-secondary">
                    {data.data?.history.slice(0, shown).map((h) => (
                      <tr
                        key={h.id}
                        className="border-t border-neutral-200 dark:border-(--hub-border)"
                      >
                        <td className="py-1.5 pe-3">{h.date}</td>
                        <td className="py-1.5 pe-3">{h.sleepHours ?? '—'}</td>
                        <td className="py-1.5 pe-3">{h.sleepQuality ?? '—'}</td>
                        <td className="py-1.5 pe-3">{h.exerciseMinutes ?? '—'}</td>
                        <td className="py-1.5 pe-3">
                          {h.exerciseHoursAfterLearning != null
                            ? `+${h.exerciseHoursAfterLearning}h`
                            : '—'}
                        </td>
                        <td className="py-1.5 pe-3">{h.arousal ?? '—'}</td>
                        <td className="py-1.5 pe-3 max-w-40 truncate">{h.notes ?? ''}</td>
                        <td className="py-1.5">
                          <button
                            type="button"
                            className="text-xs text-rose-700 dark:text-rose-400 underline"
                            disabled={remove.isPending}
                            onClick={() => void confirmDelete(h.date)}
                          >
                            Delete day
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
                    Show older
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
