'use client'

/**
 * Routines of up to three sessions (spec 08 file 33, AMB-402).
 *
 * Kept on this device. Every step needs the user's action: the runner shows
 * the next step with a Start link and a Skip button, never a countdown and
 * never an automatic start. Marking a step done is the user's call too.
 * Skip is silent. Ending early keeps what was done. A run left open over
 * 6 hours (or from an earlier day) is closed on load. There is no score and
 * no completion percentage anywhere.
 */
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { BUILTIN_SCENES } from '@learning-hub/core/ambient/builtin-scenes'
import {
  ROUTINE_MAX_STEPS,
  beginStep,
  closeIfStale,
  endRoutineEarly,
  finishStep,
  startRoutineRun,
  validateRoutine,
  type Routine,
  type RoutineRun,
} from '@learning-hub/core/habits/scene-link'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { skipStep } from '@learning-hub/core/habits/scene-link'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../shared-lane-catalogs'
import { currentNumerals } from '@/lib/format'

const ROUTINES_KEY = 'habit.routines.v1'
const RUN_KEY = 'habit.routine-run.v1'

function load<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function save(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage blocked: the routine simply is not kept.
  }
}

export function HabitRoutines({ locale }: { locale: string }) {
  const { t } = useAppTranslator(locale)
  const [routines, setRoutines] = useState<Routine[]>([])
  const [run, setRun] = useState<RoutineRun | null>(null)
  const [name, setName] = useState('')
  const [steps, setSteps] = useState<{ minutes: number; sceneId: string }[]>([
    { minutes: 25, sceneId: '' },
  ])
  const [error, setError] = useState<string | null>(null)

  // Load on the client only (storage and clock), closing a stale run.
  useEffect(() => {
    setRoutines(load<Routine[]>(ROUTINES_KEY, []))
    const stored = load<RoutineRun | null>(RUN_KEY, null)
    if (stored) {
      const startDay = new Date(stored.startedAtMs).toDateString()
      const closed = closeIfStale(stored, Date.now(), startDay === new Date().toDateString())
      setRun(closed)
      if (closed !== stored) save(RUN_KEY, closed)
    }
  }, [])

  const updateRun = (next: RoutineRun | null) => {
    setRun(next)
    save(RUN_KEY, next)
  }

  const add = () => {
    const routine: Routine = {
      id: `r-${Date.now()}`,
      name: name.trim(),
      steps: steps.map((s) => ({
        minutes: s.minutes,
        sceneId: s.sceneId || null,
        soundscapeId: null,
      })),
    }
    const problems = validateRoutine(routine)
    if (problems.length > 0) return setError(problems[0]!)
    const next = [...routines, routine]
    setRoutines(next)
    save(ROUTINES_KEY, next)
    setName('')
    setSteps([{ minutes: 25, sceneId: '' }])
    setError(null)
  }

  const remove = (id: string) => {
    const next = routines.filter((r) => r.id !== id)
    setRoutines(next)
    save(ROUTINES_KEY, next)
    if (run?.routineId === id) updateRun(null)
  }

  const active =
    run && run.status !== 'closed' ? routines.find((r) => r.id === run.routineId) : null

  return (
    <div className="space-y-3" dir="auto">
      <p className="label">{t('habits.routine.title')}</p>

      {active && run && (
        <div className="space-y-2 rounded border border-neutral-300/60 p-3">
          <p className="text-sm font-medium">{active.name}</p>
          {run.status === 'waiting' && (
            <>
              <p className="text-sm">
                {t('habits.routine.next', {
                  n: run.next + 1,
                  minutes: active.steps[run.next]!.minutes,
                })}
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/focus?minutes=${active.steps[run.next]!.minutes}`}
                  className="btn bg-hub-accent text-white"
                  onClick={() => updateRun(beginStep(run, active))}
                >
                  {t('habits.routine.start')}
                </Link>
                <button
                  type="button"
                  className="btn"
                  onClick={() => updateRun(skipStep(run, active))}
                >
                  {t('habits.routine.skip')}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => updateRun(endRoutineEarly(run))}
                >
                  {t('habits.routine.end')}
                </button>
              </div>
            </>
          )}
          {run.status === 'running' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm">{t('habits.routine.running')}</span>
              <button
                type="button"
                className="btn"
                onClick={() => updateRun(finishStep(run, active))}
              >
                {t('habits.routine.stepDone')}
              </button>
              <button type="button" className="btn" onClick={() => updateRun(endRoutineEarly(run))}>
                {t('habits.routine.end')}
              </button>
            </div>
          )}
        </div>
      )}

      <ul className="space-y-1">
        {routines.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span>
              {r.name} (
              {r.steps
                .map((s) => formatNumber(s.minutes, locale, undefined, currentNumerals()))
                .join(' + ')}
              )
            </span>
            {!active && (
              <button
                type="button"
                className="btn"
                onClick={() => updateRun(startRoutineRun(r, Date.now()))}
              >
                {t('habits.routine.open')}
              </button>
            )}
            <button type="button" className="btn" onClick={() => remove(r.id)}>
              {t('habits.routine.remove')}
            </button>
          </li>
        ))}
      </ul>

      <div className="space-y-2">
        <input
          aria-label={t('habits.routine.name')}
          className="input"
          placeholder={t('habits.routine.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {steps.map((s, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-2">
            <input
              aria-label={t('habits.plan.unit.minutes')}
              className="input"
              type="number"
              min={1}
              max={600}
              value={s.minutes}
              onChange={(e) =>
                setSteps(
                  steps.map((x, j) => (j === i ? { ...x, minutes: Number(e.target.value) } : x)),
                )
              }
            />
            <select
              aria-label={t('habits.link.scene')}
              className="input"
              value={s.sceneId}
              onChange={(e) =>
                setSteps(steps.map((x, j) => (j === i ? { ...x, sceneId: e.target.value } : x)))
              }
            >
              <option value="">{t('habits.link.none')}</option>
              {BUILTIN_SCENES.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                </option>
              ))}
            </select>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          {steps.length < ROUTINE_MAX_STEPS && (
            <button
              type="button"
              className="btn"
              onClick={() => setSteps([...steps, { minutes: 25, sceneId: '' }])}
            >
              {t('habits.routine.addStep')}
            </button>
          )}
          <button type="button" className="btn bg-hub-accent text-white" onClick={add}>
            {t('habits.routine.save')}
          </button>
        </div>
        {error && (
          <p dir="auto" className="text-sm text-tertiary">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
