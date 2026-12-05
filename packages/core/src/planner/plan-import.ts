/**
 * Reading a plan file into plan items (spec 19.8 PLN-171).
 *
 * The file is the one this app writes (PLN-170) or one from another calendar; either way it is data,
 * never instructions. This module decides, for every item it can read, whether the plan should add
 * it, update the item it came from, leave an unchanged one alone, or refuse it because the slot is
 * already taken by something else. Nothing here writes: the caller applies the entries it accepts,
 * so the preview a learner sees is the same list that would land.
 *
 * The conflict answer, in order:
 * 1. Same UID as an item already in the plan: `update` when the day, start, length or title differ,
 *    `skip` (unchanged) when they do not. A second import of the same file is therefore a no-op.
 * 2. No matching UID but an item already sits on that day at that minute: `refuse` with `overlap`.
 *    Two blocks in one slot is the one thing an import must not do quietly, so the preview says it.
 * 3. Otherwise `add`.
 * An item with no time of day (an all-day event) cannot be a study block: it is refused as
 * `no-time` and counted, the same way the export counts what it cannot write.
 *
 * The cap is the export's cap (`MAX_PLAN_EVENTS`): a file that would land more than that is refused
 * whole, with its total, rather than half-applied.
 */
import { MAX_PLAN_EVENTS, parsePlanIcs, type PlanIcsItem } from './ics'
import {
  normalizeExceptions,
  occurrenceDays,
  type PlanSeries,
  type PlanSeriesException,
} from './recurrence-exceptions'
import { planDayAdd } from './plan-days'

/** A plan item already stored, as the caller reads it: the UID it came from, if it has one. */
export interface PlanImportExisting {
  uid: string | null
  day: string
  startMinute: number | null
  minutes: number | null
  title: string
}

export type PlanImportAction = 'add' | 'update' | 'skip' | 'refuse'

/** Why an entry is not a plain `add`. */
export type PlanImportReason = 'unchanged' | 'overlap' | 'no-time'

export interface PlanImportEntry {
  uid: string
  title: string
  day: string
  startMinute: number | null
  minutes: number | null
  action: PlanImportAction
  reason?: PlanImportReason
}

export interface PlanImportCounts {
  add: number
  update: number
  skip: number
  refuse: number
}

export interface PlanImportOk {
  ok: true
  entries: PlanImportEntry[]
  counts: PlanImportCounts
  /** What the file held that cannot land, by reason, so the preview can say it in one line. */
  skipped: { noTime: number; overlap: number; unreadable: number }
  /** The days the entries touch, inclusive. */
  from: string
  to: string
  cap: number
  /** Repeating blocks in the file, expanded into their dated occurrences. */
  series: number
  /** Exceptions carried by those series, skipped or moved. */
  exceptions: number
}

export type PlanImportResult =
  | PlanImportOk
  | { ok: false; reason: 'too_large' | 'not_a_calendar' }
  | { ok: false; reason: 'over_cap'; total: number; cap: number }

const slotKey = (day: string, startMinute: number | null): string =>
  `${day}@${startMinute === null ? 'allday' : startMinute}`

const sameItem = (a: PlanIcsItem, b: PlanImportExisting): boolean =>
  a.day === b.day &&
  a.startMinute === b.startMinute &&
  a.minutes === b.minutes &&
  a.title === b.title

/**
 * Expand a series into the dated occurrences it has inside its own span, applying its skipped and
 * edited exceptions. An edited occurrence keeps its own start and length; a skipped one is gone.
 */
function seriesItems(
  series: PlanSeries,
  exceptions: readonly PlanSeriesException[],
): PlanIcsItem[] {
  const { kept } = normalizeExceptions(series, exceptions)
  const byDay = new Map(kept.map((e) => [e.occurrenceDay, e]))
  // An open-ended series has no last day to enumerate: a year from its start is what a plan file can
  // carry anyway, and saying so here is better than an unbounded loop.
  const lastDay = series.endDay ?? planDayAdd(series.startDay, 365)
  const out: PlanIcsItem[] = []
  for (const day of occurrenceDays(series, series.startDay, lastDay)) {
    const ex = byDay.get(day)
    if (ex && ex.kind === 'skipped') continue
    const edited = ex && ex.kind === 'edited' ? ex : null
    const startMinute = edited
      ? (edited.replacementStartMinute ?? series.startMinute)
      : series.startMinute
    const minutes = edited ? (edited.replacementMinutes ?? series.minutes) : series.minutes
    const landsOn = edited?.replacementDay ?? day
    out.push({
      id: `${series.id}@${day}`,
      uid: `${series.id}@${day}`,
      kind: 'block',
      title: series.title,
      day: landsOn,
      startMinute,
      minutes,
    })
  }
  return out
}

/**
 * Read a plan file and say what would land. `existing` is what the plan holds today (its items with
 * the UID each came from, when it has one), so a second import of the same file changes nothing.
 */
export function planImportFromIcs(
  text: string,
  opts: { zone: string; existing?: readonly PlanImportExisting[]; cap?: number },
): PlanImportResult {
  const cap = opts.cap ?? MAX_PLAN_EVENTS
  const parsed = parsePlanIcs(text, { zone: opts.zone })
  if (!parsed.ok) return { ok: false, reason: parsed.reason }

  const candidates: PlanIcsItem[] = [...parsed.items]
  for (const s of parsed.series) candidates.push(...seriesItems(s, parsed.exceptions))
  if (candidates.length > cap)
    return { ok: false, reason: 'over_cap', total: candidates.length, cap }

  const byUid = new Map<string, PlanImportExisting>()
  for (const e of opts.existing ?? []) if (e.uid) byUid.set(e.uid, e)
  const takenSlots = new Set(
    (opts.existing ?? [])
      .filter((e) => e.startMinute !== null)
      .map((e) => slotKey(e.day, e.startMinute)),
  )

  const entries: PlanImportEntry[] = []
  const counts: PlanImportCounts = { add: 0, update: 0, skip: 0, refuse: 0 }
  const skipped = { noTime: 0, overlap: 0, unreadable: parsed.preview.unreadable }

  for (const item of candidates) {
    const uid = item.uid ?? String(item.id)
    const base = {
      uid,
      title: item.title,
      day: item.day,
      startMinute: item.startMinute,
      minutes: item.minutes,
    }
    if (item.startMinute === null || item.minutes === null) {
      entries.push({ ...base, action: 'refuse', reason: 'no-time' })
      counts.refuse += 1
      skipped.noTime += 1
      continue
    }
    const known = byUid.get(uid)
    if (known) {
      if (sameItem(item, known)) {
        entries.push({ ...base, action: 'skip', reason: 'unchanged' })
        counts.skip += 1
      } else {
        entries.push({ ...base, action: 'update' })
        counts.update += 1
      }
      continue
    }
    if (takenSlots.has(slotKey(item.day, item.startMinute))) {
      entries.push({ ...base, action: 'refuse', reason: 'overlap' })
      counts.refuse += 1
      skipped.overlap += 1
      continue
    }
    entries.push({ ...base, action: 'add' })
    counts.add += 1
  }

  const days = entries.map((e) => e.day).sort()
  return {
    ok: true,
    entries,
    counts,
    skipped,
    from: days[0] ?? '',
    to: days[days.length - 1] ?? '',
    cap,
    series: parsed.series.length,
    exceptions: parsed.exceptions.length,
  }
}
