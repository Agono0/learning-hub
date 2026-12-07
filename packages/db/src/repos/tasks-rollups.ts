/**
 * Read-side task rollups shared by the CLI and MCP (the web handlers /api/tasks-worklog and
 * /api/tasks-finish-day compute the same shapes inline).
 */
import { dayKeyInZone } from '@learning-hub/core/time-prefs/zone'
import { getTaskItem, listTaskItems, listTimeLogs, runArchivePass, sumTimeLogs } from './tasks'

export interface WorklogRollup {
  from: string
  to: string
  totalMs: number
  perDay: { day: string; totalMs: number }[]
  perTask: {
    taskId: number
    title: string | null
    projectId: number | null
    parentId: number | null
    totalMs: number
  }[]
  logCount: number
}

/** Per-day and per-task tracked time between two YYYY-MM-DD days, inclusive. */
export function worklogRollup(from: string, to: string): WorklogRollup {
  const logs = listTimeLogs({ from, to })
  const perDay = new Map<string, number>()
  const perTask = new Map<number, number>()
  for (const log of logs) {
    perDay.set(log.day, (perDay.get(log.day) ?? 0) + log.sessionMs)
    perTask.set(log.taskId, (perTask.get(log.taskId) ?? 0) + log.sessionMs)
  }
  return {
    from,
    to,
    totalMs: logs.reduce((sum, l) => sum + l.sessionMs, 0),
    perDay: [...perDay.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([day, totalMs]) => ({ day, totalMs })),
    perTask: [...perTask.entries()]
      .map(([taskId, totalMs]) => {
        const item = getTaskItem(taskId)
        return {
          taskId,
          title: item?.title ?? null,
          projectId: item?.projectId ?? null,
          parentId: item?.parentId ?? null,
          totalMs,
        }
      })
      .sort((a, b) => b.totalMs - a.totalMs),
    logCount: logs.length,
  }
}

export interface FinishDayResult {
  day: string
  completedThatDay: { id: number; title: string }[]
  trackedMs: number
  stillOpenForDay: { id: number; title: string; due: string | null }[]
  archive: { archived: number[]; promoted: number[]; restored: number[] }
}

/**
 * `doneAt` is an instant, so the day it belongs to is a calendar day in the reader's zone (#3143).
 * Its own `YYYY-MM-DD` prefix is the UTC date, which is the wrong day for the first hours of a
 * reader east of UTC and the last hours of one west of it.
 */
export function completedOnDay(
  doneAt: string | null | undefined,
  day: string,
  zone: string,
): boolean {
  if (doneAt === null || doneAt === undefined || doneAt === '') return false
  return dayKeyInZone(new Date(doneAt), zone) === day
}

/** The end-of-day pass: what got done, time tracked, what is still due, then the archive pass. */
export function finishDay(
  day: string,
  now: string = new Date().toISOString(),
  zone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): FinishDayResult {
  const completedThatDay = listTaskItems({
    projectId: 'any',
    parentId: 'any',
    includeDone: true,
    includeWontdo: true,
  }).filter((t) => t.isDone && completedOnDay(t.doneAt, day, zone))
  const stillOpenForDay = listTaskItems({ projectId: 'any', parentId: 'any' }).filter(
    (t) => t.due?.startsWith(day) === true && !t.dueWithTime,
  )
  return {
    day,
    completedThatDay: completedThatDay.map((t) => ({ id: t.id, title: t.title })),
    trackedMs: sumTimeLogs({ from: day, to: day }),
    stillOpenForDay: stillOpenForDay.map((t) => ({ id: t.id, title: t.title, due: t.due })),
    archive: runArchivePass(undefined, now),
  }
}
