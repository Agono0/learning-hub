'use client'

/**
 * NightGuardSheet (spec 08.05, AMB-504): the one question after the learner's own stop time.
 *
 * It asks once a night, names the stop time and tomorrow's first commitment when there is one, and
 * offers three answers: start anyway, move the block to tomorrow, or turn the guard off. It never
 * interrupts a session that is already running (rule 4), and it makes no health claim (rule 6): the
 * copy says what the clock says and nothing more.
 *
 * The preferences live in localStorage through `planner-day.ts` for now; a server row is the
 * follow-up the PR names.
 */
import React, { useEffect, useState } from 'react'
import { MoonStar } from 'lucide-react'
import { afterAccept, afterOverride, nightGuardDecision, scheduleForTomorrow, type NextCommitment, type NightGuardPrefs } from '@learning-hub/core/planner/night-guard'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'
import { hydratePlannerDay, readGuardPrefs, writeGuardPrefs } from '@/lib/planner-day'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

export function NightGuardSheet({
  today,
  nowMinute,
  sessionRunning,
  nextCommitment = null,
  block,
  onMovedToTomorrow,
}: {
  today: string
  nowMinute: number
  sessionRunning: boolean
  nextCommitment?: NextCommitment | null
  block?: { id: string; minutes: number }
  onMovedToTomorrow?: (block: { id: string; date: string }) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [prefs, setPrefs] = useState<NightGuardPrefs>(() => readGuardPrefs())
  // A guard time set on another device arrives through the server row, not localStorage.
  useEffect(() => {
    let alive = true
    void hydratePlannerDay().then(() => {
      if (alive) setPrefs(readGuardPrefs())
    })
    return () => {
      alive = false
    }
  }, [])
  const [askedTonight, setAskedTonight] = useState(false)
  const [moved, setMoved] = useState<string | null>(null)

  const decision = nightGuardDecision({
    nowMinute,
    today,
    prefs,
    sessionRunning,
    askedTonight,
    nextCommitment,
  })

  const save = (next: NightGuardPrefs) => {
    setPrefs(next)
    writeGuardPrefs(next)
  }

  if (!decision.show && !moved) return null

  const startAnyway = () => {
    setAskedTonight(true)
    save(afterOverride(prefs, today))
  }

  const moveToTomorrow = () => {
    setAskedTonight(true)
    save(afterAccept(prefs))
    const result = scheduleForTomorrow(block ?? { id: 'tonight', minutes: 25 }, today)
    setMoved(result.block.date)
    onMovedToTomorrow?.({ id: result.block.id, date: result.block.date })
  }

  const turnOff = () => {
    setAskedTonight(true)
    save({ ...prefs, enabled: false })
  }

  return (
    <section
      className="panel space-y-2 border border-neutral-200 dark:border-(--hub-border)"
      role="dialog"
      aria-labelledby="night-guard-title"
    >
      <h2 id="night-guard-title" className="flex items-center gap-2 text-sm font-medium">
        <MoonStar aria-hidden className="h-4 w-4" />
        {t('planner.day.guardTitle')}
      </h2>
      <p className="text-sm text-secondary">
        {t('planner.day.guardBody', { time: decision.stopTime })}
      </p>
      {decision.nextCommitment ? (
        <p className="text-xs text-secondary">
          {t('planner.day.guardCommitment', {
            label: decision.nextCommitment.label,
            time: decision.nextCommitment.startTime,
          })}
        </p>
      ) : null}
      {moved ? (
        <p className="text-xs text-status-success-text">{t('planner.day.guardMoved')}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={startAnyway}>
          {t('planner.day.guardStart')}
        </Button>
        <Button variant="primary" onClick={moveToTomorrow}>
          {t('planner.day.guardTomorrow')}
        </Button>
        <Button variant="ghost" onClick={turnOff}>
          {t('planner.day.guardOff')}
        </Button>
      </div>
    </section>
  )
}
