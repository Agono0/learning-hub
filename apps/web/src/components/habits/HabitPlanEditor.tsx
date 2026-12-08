'use client'

/**
 * HabitPlanEditor (spec 08 file 04, AMB-300, AMB-302, AMB-303).
 *
 * The form for one habit's plan: how often it repeats, an optional target,
 * the reminder time, what it stacks after, the week start, the late night
 * option and a pause range. It sends the plan to PUT /api/habits/[id]/plan,
 * where the core rules validate it (a stack cycle comes back as a message
 * naming both habits). The prayer anchor is offered only while the
 * practice profile is switched on.
 */
import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { HABIT_ANCHORS } from '@learning-hub/core/habits/stack'
import { type HabitSchedule, type HabitTarget } from '@learning-hub/core/habits/schedule'
import type { WeekStart } from '@learning-hub/core/habits/schedule'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeFailureText } from '@/lib/write-failure'
import { TemporalInput } from '@/components/ui/temporal-input'

interface PlanDto {
  schedule: HabitSchedule
  target: HabitTarget | null
  pausedFrom: string | null
  pausedTo: string | null
  reminderMinutes: number | null
  stackAfter: string | null
  weekStart: WeekStart
  lateNight: boolean
}

interface OtherHabit {
  id: number
  name: string
}

/** Minutes from midnight to the HH:MM value of a time input, and back. */
const toHHMM = (m: number | null): string =>
  m === null
    ? ''
    : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const fromHHMM = (v: string): number | null => {
  if (!v) return null
  const [h, m] = v.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

const DEFAULT_PLAN: PlanDto = {
  schedule: { type: 'daily' },
  target: null,
  pausedFrom: null,
  pausedTo: null,
  reminderMinutes: null,
  stackAfter: null,
  weekStart: 1,
  lateNight: false,
}

export function HabitPlanEditor({
  habitId,
  others,
  locale,
  practiceEnabled,
}: {
  habitId: number
  others: OtherHabit[]
  locale: string
  practiceEnabled: boolean
}) {
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  const [plan, setPlan] = useState<PlanDto>(DEFAULT_PLAN)
  const [message, setMessage] = useState<string | null>(null)

  // Load the saved plan whenever another habit is picked.
  useEffect(() => {
    let live = true
    setMessage(null)
    apiGet<{ plan: PlanDto | null }>(`/api/habits/${habitId}/plan`)
      .then((r) => {
        if (live) setPlan(r.plan ?? DEFAULT_PLAN)
      })
      .catch(() => {
        if (live) setPlan(DEFAULT_PLAN)
      })
    return () => {
      live = false
    }
  }, [habitId])

  const save = useMutation({
    mutationFn: () =>
      apiSend(`/api/habits/${habitId}/plan`, 'PUT', {
        ...plan,
        practiceEnabled,
        tzOffset: new Date().getTimezoneOffset(),
      }),
    onSuccess: () => {
      setMessage(t('habits.plan.saved'))
      void qc.invalidateQueries({ queryKey: ['habit-insights', habitId] })
    },
    onError: (e) => setMessage(writeFailureText(e, 'failure.what.change')),
  })

  const set = (patch: Partial<PlanDto>) => setPlan((p) => ({ ...p, ...patch }))
  const sched = plan.schedule
  const anchors = HABIT_ANCHORS.filter((a) => a !== 'prayer-time' || practiceEnabled)

  const setType = (type: HabitSchedule['type']) => {
    const today = new Date().toISOString().slice(0, 10)
    if (type === 'daily') set({ schedule: { type } })
    if (type === 'weekdays') set({ schedule: { type, days: [1, 2, 3, 4, 5] } })
    if (type === 'timesPerWeek') set({ schedule: { type, times: 3 } })
    if (type === 'everyNDays') set({ schedule: { type, n: 2, anchor: today } })
  }

  return (
    <div className="space-y-3" dir="auto">
      <p className="label">{t('habits.plan.title')}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs text-tertiary">{t('habits.plan.schedule')}</span>
          <select
            className="input"
            value={sched.type}
            onChange={(e) => setType(e.target.value as HabitSchedule['type'])}
          >
            {(['daily', 'weekdays', 'timesPerWeek', 'everyNDays'] as const).map((k) => (
              <option key={k} value={k}>
                {t(`habits.plan.${k}`)}
              </option>
            ))}
          </select>
        </label>

        {sched.type === 'timesPerWeek' && (
          <label className="block space-y-1">
            <span className="text-xs text-tertiary">{t('habits.plan.times')}</span>
            <input
              className="input"
              type="number"
              min={1}
              max={7}
              value={sched.times}
              onChange={(e) =>
                set({ schedule: { type: 'timesPerWeek', times: Number(e.target.value) } })
              }
            />
          </label>
        )}
        {sched.type === 'everyNDays' && (
          <label className="block space-y-1">
            <span className="text-xs text-tertiary">{t('habits.plan.n')}</span>
            <input
              className="input"
              type="number"
              min={2}
              max={30}
              value={sched.n}
              onChange={(e) =>
                set({
                  schedule: { type: 'everyNDays', n: Number(e.target.value), anchor: sched.anchor },
                })
              }
            />
          </label>
        )}
      </div>

      {sched.type === 'weekdays' && (
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3, 4, 5, 6].map((d) => {
            const on = sched.days.includes(d as 0)
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                className={`btn ${on ? 'bg-hub-accent text-white' : ''}`}
                onClick={() =>
                  set({
                    schedule: {
                      type: 'weekdays',
                      days: (on
                        ? sched.days.filter((x) => x !== d)
                        : [...sched.days, d].sort()) as typeof sched.days,
                    },
                  })
                }
              >
                {t(`habits.plan.day${d}`)}
              </button>
            )
          })}
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-3">
        <label className="block space-y-1">
          <span className="text-xs text-tertiary">{t('habits.plan.target')}</span>
          <select
            className="input"
            value={plan.target?.unit ?? 'none'}
            onChange={(e) =>
              set({
                target:
                  e.target.value === 'none'
                    ? null
                    : {
                        unit: e.target.value as HabitTarget['unit'],
                        value: plan.target?.value ?? 1,
                      },
              })
            }
          >
            <option value="none">{t('habits.plan.targetNone')}</option>
            {(['count', 'minutes', 'pages'] as const).map((u) => (
              <option key={u} value={u}>
                {t(`habits.plan.unit.${u}`)}
              </option>
            ))}
          </select>
        </label>
        {plan.target && (
          <label className="block space-y-1">
            <span className="text-xs text-tertiary">
              {t(`habits.plan.unit.${plan.target.unit}`)}
            </span>
            <input
              className="input"
              type="number"
              min={1}
              value={plan.target.value}
              onChange={(e) =>
                set({ target: { unit: plan.target!.unit, value: Number(e.target.value) } })
              }
            />
          </label>
        )}
        <label className="block space-y-1">
          <span className="text-xs text-tertiary">{t('habits.plan.reminder')}</span>
          <TemporalInput
            className="input"
            type="time"
            value={toHHMM(plan.reminderMinutes)}
            onChange={(e) => set({ reminderMinutes: fromHHMM(e.target.value) })}
          />
        </label>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs text-tertiary">{t('habits.plan.stack')}</span>
          <select
            className="input"
            value={plan.stackAfter ?? ''}
            onChange={(e) => set({ stackAfter: e.target.value || null })}
          >
            <option value="">{t('habits.plan.stackNone')}</option>
            {anchors.map((a) => (
              <option key={a} value={a}>
                {t(`habits.plan.anchor.${a}`)}
              </option>
            ))}
            {others
              .filter((o) => o.id !== habitId)
              .map((o) => (
                <option key={o.id} value={String(o.id)}>
                  {o.name}
                </option>
              ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-tertiary">{t('habits.plan.weekStart')}</span>
          <select
            className="input"
            value={plan.weekStart}
            onChange={(e) => set({ weekStart: Number(e.target.value) as WeekStart })}
          >
            {([1, 6, 0] as const).map((d) => (
              <option key={d} value={d}>
                {t(`habits.plan.day${d}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-tertiary">{t('habits.plan.pauseFrom')}</span>
          <TemporalInput
            className="input"
            type="date"
            value={plan.pausedFrom ?? ''}
            onChange={(e) => set({ pausedFrom: e.target.value || null })}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-tertiary">{t('habits.plan.pauseTo')}</span>
          <TemporalInput
            className="input"
            type="date"
            value={plan.pausedTo ?? ''}
            onChange={(e) => set({ pausedTo: e.target.value || null })}
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={plan.lateNight}
          onChange={(e) => set({ lateNight: e.target.checked })}
        />
        {t('habits.plan.lateNight')}
      </label>

      <div className="flex items-center gap-3">
        <button
          type="button"
          className="btn bg-hub-accent text-white"
          disabled={save.isPending}
          onClick={() => save.mutate()}
        >
          {t('habits.plan.save')}
        </button>
        {message && <span className="text-sm text-secondary">{message}</span>}
      </div>
    </div>
  )
}
