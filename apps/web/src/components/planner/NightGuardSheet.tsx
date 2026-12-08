'use client'

/**
 * NightGuardSheet (spec 08.05, AMB-504): the one question after the learner's own stop time.
 *
 * It asks once a night, names the stop time and tomorrow's first commitment when there is one, and
 * offers three answers: start anyway, move the block to tomorrow, or turn the guard off. It never
 * interrupts a session that is already running (rule 4), and it makes no health claim (rule 6): the
 * copy says what the clock says and nothing more.
 *
 * The move is a real write, not a message: the page passes the block that is still open tonight and
 * a callback that moves it through `PATCH /api/planner/blocks/:id`, and the guard says "moved" only
 * after that write landed, naming the time tomorrow took it and saying how long it holds: the next
 * rebuild of that range places the week from the template again, so the move is gone from then on.
 * With no block left there is nothing to
 * move, so the answer is not offered at all rather than offered and ignored. A day with no room for
 * the block answers 409 `no_room_on_day` and the guard says so and stays up.
 *
 * The preferences live in localStorage through `planner-day.ts` for now; a server row is the
 * follow-up the PR names.
 */
import React, { useEffect, useState } from 'react'
import { MoonStar } from 'lucide-react'
import {
  afterAccept,
  afterOverride,
  nightGuardDecision,
  scheduleForTomorrow,
  type NextCommitment,
  type NightGuardPrefs,
} from '@learning-hub/core/planner/night-guard'
import { useStoredSetting } from '@/lib/settings-store'
import { formatAppClock } from '@/lib/format'
import { Button } from '@/ui'
import { hydratePlannerDay, readGuardPrefs, writeGuardPrefs } from '@/lib/planner-day'
import { reportWriteFailure } from '@/lib/write-failure'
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
  /** Tonight's block that is still open. Without one there is nothing to move, so no move answer. */
  block?: { id: string; minutes: number }
  /**
   * Writes the move and answers the slot tomorrow took it. Rejects when nothing moved; a rejection
   * with `code: 'no_room_on_day'` is the one refusal this sheet has words for.
   */
  onMovedToTomorrow?: (block: { id: string; date: string }) => Promise<{ startMinute: number }>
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
  const [moved, setMoved] = useState<{ date: string; startMinute: number } | null>(null)
  const [moving, setMoving] = useState(false)
  const [noRoom, setNoRoom] = useState(false)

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

  // The night is closed by the move, so the guard is only dismissed after the write landed: a
  // refusal leaves it up, with the reason, instead of telling the learner their night is planned.
  const moveToTomorrow = async () => {
    if (!block || !onMovedToTomorrow) return
    setMoving(true)
    setNoRoom(false)
    const result = scheduleForTomorrow(block, today)
    try {
      const placed = await onMovedToTomorrow({ id: result.block.id, date: result.block.date })
      setAskedTonight(true)
      save(afterAccept(prefs))
      setMoved({ date: result.block.date, startMinute: placed.startMinute })
    } catch (err) {
      if ((err as { code?: string }).code === 'no_room_on_day') setNoRoom(true)
      else reportWriteFailure(err, 'failure.what.plannedBlock')
    } finally {
      setMoving(false)
    }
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
        {t('planner.day.guardBody', { time: formatAppClock(decision.stopMinute) })}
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
        <p className="text-xs text-status-success-text">
          {t('planner.day.guardMoved', { time: formatAppClock(moved.startMinute) })}
        </p>
      ) : null}
      {noRoom ? (
        <p className="text-xs text-status-warning-text">{t('planner.day.guardNoRoom')}</p>
      ) : null}
      {/* Once the move landed the night is closed, so the answers go with it: asking again would
          offer to move a block that is already on tomorrow. */}
      {moved ? null : (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={startAnyway}>
            {t('planner.day.guardStart')}
          </Button>
          {block && onMovedToTomorrow ? (
            <Button variant="primary" onClick={() => void moveToTomorrow()} loading={moving}>
              {t('planner.day.guardTomorrow')}
            </Button>
          ) : null}
          <Button variant="ghost" onClick={turnOff}>
            {t('planner.day.guardOff')}
          </Button>
        </div>
      )}
    </section>
  )
}
