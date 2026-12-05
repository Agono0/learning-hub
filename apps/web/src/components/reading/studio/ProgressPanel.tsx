'use client'

/**
 * Reading time and the reader's own goal (spec 18/23 BMK-005, BMK-006).
 *
 * Two modules, one surface: a reading log the reader starts and stops, and a weekly goal drawn from
 * it. The log counts only the time the page was in front of the reader and they were not idle — a
 * gap longer than the idle cutoff is time away, not time read (goals.ts) — and the twelve weeks are
 * summed from the same sessions the goal counts, so the two cannot disagree. Nothing here is shared:
 * the only way out is a CSV the reader makes for themselves.
 *
 * Sessions are device-local, like the goal. Both are the reader's own numbers about their own
 * reading, and the library row has nowhere to put them.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, EmptyState, Panel, SelectField, TextField } from '@/ui'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import {
  IDLE_CUTOFF_SECONDS,
  MAX_WEEKLY_TARGET,
  activeSeconds,
  goalProgress,
  mergeGoals,
  pauseGoal,
  setGoal,
  type GoalUnit,
  type ReadingGoal,
  type ReadingTick,
} from '@learning-hub/core/reading/goals'
import {
  STATS_WEEKS,
  canShareFromStats,
  statsCsv,
  weeklyStats,
  weeklyTotal,
  type ReadingSession,
} from '@learning-hub/core/reading/stats'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { useStudioSources } from '@/components/reading/studio/use-studio-sources'
import '../reading-lane-catalogs'

const SESSIONS_KEY = 'reading.studio.sessions'
const GOAL_KEY = 'reading.studio.goal'

/** A page is estimated at this many words, said out loud where the estimate is used. */
const WORDS_PER_PAGE = 300

function readSessions(): ReadingSession[] {
  const raw = readDeviceStorage(SESSIONS_KEY)
  if (raw === null) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((row): row is ReadingSession => {
      if (row === null || typeof row !== 'object') return false
      const value = row as Partial<ReadingSession>
      return typeof value.startedAt === 'string' && typeof value.seconds === 'number'
    })
  } catch {
    return []
  }
}

function readGoal(): ReadingGoal | null {
  const raw = readDeviceStorage(GOAL_KEY)
  if (raw === null) return null
  try {
    const parsed = JSON.parse(raw) as ReadingGoal
    return parsed !== null && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function download(name: string, body: string, type: string): void {
  if (typeof window === 'undefined') return
  const blob = new Blob([body], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

export function ProgressPanel({ className }: { className?: string }) {
  const { t, locale } = useReadingTranslator()
  const { sources } = useStudioSources()
  const [sessions, setSessions] = useState<ReadingSession[]>([])
  const [goal, setGoalState] = useState<ReadingGoal | null>(null)
  const [unit, setUnit] = useState<GoalUnit>('minutes')
  const [target, setTarget] = useState('60')
  const [goalError, setGoalError] = useState(false)
  const [running, setRunning] = useState<{ sourceId: number; startedAt: string } | null>(null)
  const [counted, setCounted] = useState(0)
  const [sourceId, setSourceId] = useState<string>('')
  const ticks = useRef<ReadingTick[]>([])
  const lastInput = useRef<number>(0)

  useEffect(() => {
    setSessions(readSessions())
    const stored = readGoal()
    setGoalState(stored)
    if (stored !== null) {
      setUnit(stored.unit)
      setTarget(String(stored.perWeek))
    }
  }, [])

  useEffect(() => {
    const mark = () => {
      lastInput.current = Date.now()
    }
    mark()
    window.addEventListener('pointerdown', mark)
    window.addEventListener('keydown', mark)
    window.addEventListener('scroll', mark, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', mark)
      window.removeEventListener('keydown', mark)
      window.removeEventListener('scroll', mark)
    }
  }, [])

  // One tick a second while the log runs: visible and active are what the idle cutoff reads.
  useEffect(() => {
    if (running === null) return
    const interval = setInterval(() => {
      const now = Date.now()
      const visible = typeof document === 'undefined' || document.visibilityState === 'visible'
      const active = now - lastInput.current <= IDLE_CUTOFF_SECONDS * 1000
      ticks.current = [...ticks.current, { at: Math.floor(now / 1000), visible, active }]
      setCounted(activeSeconds(ticks.current))
    }, 1000)
    return () => clearInterval(interval)
  }, [running])

  const start = () => {
    if (sourceId === '') return
    ticks.current = []
    setCounted(0)
    setRunning({ sourceId: Number(sourceId), startedAt: new Date().toISOString() })
  }

  const stop = useCallback(
    (finished: boolean) => {
      if (running === null) return
      const seconds = activeSeconds(ticks.current)
      const source = sources.find((entry) => entry.numericId === running.sourceId)
      const session: ReadingSession = {
        sourceId: running.sourceId,
        startedAt: running.startedAt,
        seconds,
        pages: finished && source !== undefined ? Math.round(source.wordCount / WORDS_PER_PAGE) : 0,
        finished,
      }
      const next = [...sessions, session]
      setSessions(next)
      writeDeviceStorage(SESSIONS_KEY, JSON.stringify(next))
      setRunning(null)
      ticks.current = []
      setCounted(0)
    },
    [running, sessions, sources],
  )

  const rows = useMemo(() => weeklyStats(sessions, { now: new Date() }), [sessions])
  const done = weeklyTotal(rows, unit)
  const progress = goalProgress(goal, done)
  const shareable = canShareFromStats()

  const applyGoal = () => {
    const result = setGoal({ unit, perWeek: Number(target), updatedAt: new Date().toISOString() })
    if (!result.ok) {
      setGoalError(true)
      return
    }
    setGoalError(false)
    // The newer edit wins when two devices both moved the goal; here the local edit is the newer one.
    const merged = mergeGoals(result.goal, goal)
    setGoalState(merged)
    writeDeviceStorage(GOAL_KEY, JSON.stringify(merged))
  }

  const togglePause = () => {
    if (goal === null) return
    const next = pauseGoal(goal, !goal.paused, new Date().toISOString())
    setGoalState(next)
    writeDeviceStorage(GOAL_KEY, JSON.stringify(next))
  }

  return (
    <Panel className={className} title={t('l6.stats.title')} data-testid="progress-panel">
      <p className="text-xs text-tertiary">{t('l6d.progress.note')}</p>

      <div className="flex flex-wrap items-end gap-2">
        <SelectField
          label={t('l6d.progress.document')}
          value={sourceId}
          onChange={(event) => setSourceId(event.target.value)}
          className="w-64"
        >
          <option value="">{t('l6d.progress.pick')}</option>
          {sources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.title}
            </option>
          ))}
        </SelectField>
        {running === null ? (
          <Button onClick={start} disabled={sourceId === ''}>
            {t('l6d.progress.start')}
          </Button>
        ) : (
          <>
            <span className="text-sm" role="status" aria-live="polite">
              {t('l6d.progress.counted', {
                minutes: String(Math.floor(counted / 60)),
                seconds: String(counted % 60),
              })}
            </span>
            <Button onClick={() => stop(false)}>{t('l6d.progress.stop')}</Button>
            <Button variant="ghost" onClick={() => stop(true)}>
              {t('l6d.progress.stopFinished')}
            </Button>
          </>
        )}
      </div>

      {sessions.length === 0 ? (
        <EmptyState title={t('l6d.progress.empty')} description={t('l6d.progress.emptyNote')} />
      ) : (
        <div className="space-y-2" data-testid="progress-weeks">
          <table className="w-full text-xs">
            <caption className="sr-only">
              {t('l6.stats.weeks', { weeks: String(STATS_WEEKS) })}
            </caption>
            <thead>
              <tr className="text-start text-tertiary">
                <th scope="col" className="text-start font-medium">
                  {t('l6d.progress.week')}
                </th>
                <th scope="col" className="text-start font-medium">
                  {t('l6.stats.minutes')}
                </th>
                <th scope="col" className="text-start font-medium">
                  {t('l6.stats.pages')}
                </th>
                <th scope="col" className="text-start font-medium">
                  {t('l6.stats.finished')}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(-6).map((row) => (
                <tr key={row.weekStart}>
                  <th scope="row" className="text-start font-normal" dir="ltr">
                    {row.weekStart}
                  </th>
                  <td>{row.minutes}</td>
                  <td>{row.pages}</td>
                  <td>{row.finished}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Button
            variant="ghost"
            onClick={() => download('reading-weeks.csv', statsCsv(rows), 'text/csv;charset=utf-8')}
          >
            {t('l6.stats.export')}
          </Button>
          {!shareable ? <p className="text-xs text-tertiary">{t('l6.stats.private')}</p> : null}
        </div>
      )}

      <section aria-label={t('l6.goal.title')} className="space-y-2">
        <div className="flex flex-wrap items-end gap-2">
          <SelectField
            label={t('l6d.progress.unit')}
            value={unit}
            onChange={(event) => setUnit(event.target.value as GoalUnit)}
            className="w-40"
          >
            <option value="minutes">{t('l6.goal.unit.minutes')}</option>
            <option value="pages">{t('l6.goal.unit.pages')}</option>
          </SelectField>
          <TextField
            label={t('l6d.progress.perWeek')}
            type="number"
            min={1}
            max={MAX_WEEKLY_TARGET}
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            className="w-32"
            error={goalError ? t('l6d.progress.badTarget') : undefined}
          />
          <Button onClick={applyGoal}>{t('l6d.progress.setGoal')}</Button>
          {goal !== null ? (
            <Button variant="ghost" aria-pressed={goal.paused} onClick={togglePause}>
              {goal.paused ? t('l6d.progress.resumeGoal') : t('l6d.progress.pauseGoal')}
            </Button>
          ) : null}
        </div>
        {progress === null ? (
          <p className="text-xs text-tertiary">{t('l6.goal.off')}</p>
        ) : (
          <div className="space-y-1" data-testid="goal-progress">
            <p className="text-sm">
              {t(progress.messageKey, {
                done: String(progress.done),
                target: String(progress.target),
                remaining: String(progress.remaining),
              })}
            </p>
            <div
              className="h-2 w-full overflow-hidden rounded bg-black/10 dark:bg-white/10"
              role="progressbar"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('l6.goal.title')}
            >
              <div className="h-full bg-ac-text/70" style={{ width: `${progress.percent}%` }} />
            </div>
            <p className="text-xs text-tertiary">
              {t('l6d.progress.thisWeek', {
                done: String(progress.done),
                target: String(progress.target),
              })}
            </p>
          </div>
        )}
      </section>

      {running !== null ? (
        <p className="text-xs text-tertiary" dir="ltr">
          {new Date(running.startedAt).toLocaleTimeString(locale)}
        </p>
      ) : null}
    </Panel>
  )
}
