/**
 * Recurrence exceptions for repeating study blocks (spec 19.8 PLN-175). A repeating block that
 * the learner edited or skipped once keeps that one-off through export, import and sync, so the
 * plan never quietly re-adds a session the learner removed.
 *
 * A series is a weekly pattern with a start, an optional end and a start minute on the wall clock
 * of its own zone. An exception names one occurrence of it and says whether it was skipped or
 * edited. Pure rules: storage and the calendar file are other modules' (`planner/ics.ts`).
 *
 * - An exception attaches to its series by id; one outside the series' span, or on a day the
 *   series does not occur, is dropped and counted (rule 5), never silently kept.
 * - A series holds at most `MAX_EXCEPTIONS_PER_SERIES` exceptions; past that it is split at an
 *   occurrence boundary so none is dropped (rule 4).
 * - Changing the series rule asks keep, drop or reset and says what each does (rule 6).
 * - A zone change is not an exception and never makes one: nothing here reads a zone offset.
 */
import { MAX_EXCEPTIONS_PER_SERIES, type RuleEditChoice } from '../study-plan-rules/calendar-rules'
import { addDaysToDayKey, diffDayKeys, parseDayKey } from '../time-prefs/zone'

// Rule 4's cap (200, `proposal`) and the keep, drop or reset choice are the ones the instant-based
// rules in `study-plan-rules/calendar-rules.ts` already name; this module reads them from there
// so the two layers cannot disagree about either.

/** A weekly study block that repeats. Weekdays are 0 (Sunday) to 6 (Saturday). */
export interface PlanSeries {
  id: string
  title: string
  /** First day the series may occur on, YYYY-MM-DD in `zone`. */
  startDay: string
  /** Last day it may occur on, inclusive, or null for no end. */
  endDay: string | null
  weekdays: number[]
  startMinute: number
  minutes: number
  /** The IANA zone whose wall clock `startMinute` is read on. */
  zone: string
}

export type PlanExceptionKind = 'edited' | 'skipped'

export interface PlanSeriesException {
  seriesId: string
  /** The occurrence this is about, YYYY-MM-DD in the series' zone. */
  occurrenceDay: string
  kind: PlanExceptionKind
  /** For `edited`: where the occurrence moved to. Omitted fields keep the series' value. */
  replacementDay?: string
  replacementStartMinute?: number
  replacementMinutes?: number
}

/** The weekday of a day key, 0 (Sunday) to 6. */
export function weekdayOfDay(day: string): number {
  const p = parseDayKey(day)
  if (!p) throw new RangeError(`not a day key: ${day}`)
  return new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()
}

/** True when the series has an occurrence on `day`. */
export function occursOn(series: PlanSeries, day: string): boolean {
  if (diffDayKeys(series.startDay, day) < 0) return false
  if (series.endDay !== null && diffDayKeys(day, series.endDay) < 0) return false
  return series.weekdays.includes(weekdayOfDay(day))
}

/** Every occurrence day of the series inside `[from, to]`, in order. */
export function occurrenceDays(series: PlanSeries, from: string, to: string): string[] {
  const start = diffDayKeys(from, series.startDay) > 0 ? series.startDay : from
  const end = series.endDay !== null && diffDayKeys(series.endDay, to) > 0 ? series.endDay : to
  const out: string[] = []
  for (let d = start; diffDayKeys(d, end) >= 0; d = addDaysToDayKey(d, 1)) {
    if (series.weekdays.includes(weekdayOfDay(d))) out.push(d)
  }
  return out
}

export interface NormalizedExceptions {
  kept: PlanSeriesException[]
  /** Rule 5: before the series starts or after it ends. */
  droppedOutOfSpan: number
  /** On a day the series does not occur on. */
  droppedNotAnOccurrence: number
  /** Two exceptions for one occurrence: the later one in the list wins, the earlier is counted here. */
  replacedDuplicates: number
}

/**
 * The exceptions that belong to `series`, in occurrence order, with a count of everything left
 * out and why. Exceptions for another series are not this function's business and are ignored
 * without a count.
 */
export function normalizeExceptions(
  series: PlanSeries,
  exceptions: readonly PlanSeriesException[],
): NormalizedExceptions {
  const byDay = new Map<string, PlanSeriesException>()
  let droppedOutOfSpan = 0
  let droppedNotAnOccurrence = 0
  let replacedDuplicates = 0
  for (const ex of exceptions) {
    if (ex.seriesId !== series.id) continue
    const before = diffDayKeys(series.startDay, ex.occurrenceDay) < 0
    const after = series.endDay !== null && diffDayKeys(series.endDay, ex.occurrenceDay) > 0
    if (before || after) {
      droppedOutOfSpan += 1
      continue
    }
    if (!series.weekdays.includes(weekdayOfDay(ex.occurrenceDay))) {
      droppedNotAnOccurrence += 1
      continue
    }
    if (byDay.has(ex.occurrenceDay)) replacedDuplicates += 1
    byDay.set(ex.occurrenceDay, ex)
  }
  const kept = [...byDay.values()].sort((a, b) => a.occurrenceDay.localeCompare(b.occurrenceDay))
  return { kept, droppedOutOfSpan, droppedNotAnOccurrence, replacedDuplicates }
}

export interface SplitSeries {
  series: PlanSeries
  exceptions: PlanSeriesException[]
}

/**
 * Rule 4: a series with more than `cap` exceptions becomes several series, cut on the day of the
 * first exception of each later chunk, so every exception lands in exactly one part and none is
 * dropped. The first part keeps the original id; later parts get `<id>.<n>`. A series at or under
 * the cap comes back as the single part it was.
 */
export function splitAtCap(
  series: PlanSeries,
  exceptions: readonly PlanSeriesException[],
  cap: number = MAX_EXCEPTIONS_PER_SERIES,
): SplitSeries[] {
  if (!Number.isInteger(cap) || cap < 1)
    throw new RangeError(`cap must be a positive integer: ${cap}`)
  const { kept } = normalizeExceptions(series, exceptions)
  if (kept.length <= cap) return [{ series, exceptions: kept }]
  const parts: SplitSeries[] = []
  for (let i = 0; i < kept.length; i += cap) {
    const chunk = kept.slice(i, i + cap)
    const next = kept[i + cap]
    const startDay = i === 0 ? series.startDay : chunk[0].occurrenceDay
    const endDay = next ? addDaysToDayKey(next.occurrenceDay, -1) : series.endDay
    const n = parts.length
    parts.push({
      series: { ...series, id: n === 0 ? series.id : `${series.id}.${n}`, startDay, endDay },
      exceptions: chunk.map((ex) => ({
        ...ex,
        seriesId: n === 0 ? series.id : `${series.id}.${n}`,
      })),
    })
  }
  return parts
}

export interface PlanRuleEditResult {
  exceptions: PlanSeriesException[]
  /** Edited exceptions that no longer land on an occurrence and are carried as one-off blocks. */
  carriedAsSingles: PlanSeriesException[]
  /** The line the sheet shows for the choice, as a catalog key and its values. */
  statement: {
    key: 'pln.exc.keep' | 'pln.exc.drop' | 'pln.exc.reset'
    params: Record<string, number>
  }
}

/**
 * Apply the choice after the rule changed from `before` to `after`.
 *
 * - `keep`: every exception stays. One that no longer lands on an occurrence of the new rule is
 *   an edited one-off (carried as a single block) or a skip with nothing left to skip (counted).
 * - `drop`: exceptions that no longer land on an occurrence of the new rule are removed; the rest stay.
 * - `reset`: every exception is removed, so each skipped session returns and each edit reverts.
 */
export function applyPlanRuleEdit(
  after: PlanSeries,
  exceptions: readonly PlanSeriesException[],
  choice: RuleEditChoice,
): PlanRuleEditResult {
  const own = exceptions.filter((e) => e.seriesId === after.id)
  const fits = (e: PlanSeriesException): boolean => occursOn(after, e.occurrenceDay)
  const fitting = own.filter(fits)
  const orphaned = own.filter((e) => !fits(e))
  if (choice === 'reset') {
    return {
      exceptions: [],
      carriedAsSingles: [],
      statement: {
        key: 'pln.exc.reset',
        params: {
          skipped: own.filter((e) => e.kind === 'skipped').length,
          edited: own.filter((e) => e.kind === 'edited').length,
        },
      },
    }
  }
  if (choice === 'drop') {
    return {
      exceptions: fitting,
      carriedAsSingles: [],
      statement: {
        key: 'pln.exc.drop',
        params: { removed: orphaned.length, kept: fitting.length },
      },
    }
  }
  const carried = orphaned.filter((e) => e.kind === 'edited')
  return {
    exceptions: fitting,
    carriedAsSingles: carried,
    statement: {
      key: 'pln.exc.keep',
      params: {
        kept: fitting.length,
        carried: carried.length,
        unmatchedSkips: orphaned.length - carried.length,
      },
    },
  }
}

/** A comparable key for one exception, so two sets can be checked for equality (rule 7). */
export function exceptionKey(e: PlanSeriesException): string {
  return [
    e.seriesId,
    e.occurrenceDay,
    e.kind,
    e.kind === 'edited' ? (e.replacementDay ?? '') : '',
    e.kind === 'edited' ? (e.replacementStartMinute ?? '') : '',
    e.kind === 'edited' ? (e.replacementMinutes ?? '') : '',
  ].join('|')
}

/** True when both lists hold the same exceptions, in any order. */
export function sameExceptions(
  a: readonly PlanSeriesException[],
  b: readonly PlanSeriesException[],
): boolean {
  const ka = a.map(exceptionKey).sort()
  const kb = b.map(exceptionKey).sort()
  return ka.length === kb.length && ka.every((k, i) => k === kb[i])
}

/**
 * An edited exception with every replacement field filled from the series where it was left out.
 * A skipped exception comes back unchanged. The calendar file always states all three, so a
 * round trip compares like with like.
 */
export function completeException(series: PlanSeries, e: PlanSeriesException): PlanSeriesException {
  if (e.kind === 'skipped')
    return { seriesId: e.seriesId, occurrenceDay: e.occurrenceDay, kind: 'skipped' }
  return {
    seriesId: e.seriesId,
    occurrenceDay: e.occurrenceDay,
    kind: 'edited',
    replacementDay: e.replacementDay ?? e.occurrenceDay,
    replacementStartMinute: e.replacementStartMinute ?? series.startMinute,
    replacementMinutes: e.replacementMinutes ?? series.minutes,
  }
}
