/**
 * PLN-110 / PLN-323 — placing a plan's minutes into a day's real free time.
 *
 * `buildStudyPlan` says how many minutes each weekday gets per course; this module says WHEN. It is
 * pure: the caller passes the days (study hours, busy intervals, the earliest minute that may be
 * used) and gets back dated blocks plus the figures the screen states.
 *
 * The rules, from spec 19.2 (PLN-110) and 19.24 (PLN-323):
 *  - Placement stays inside the day's study hours and never overlaps a busy interval.
 *  - Nothing is placed before `notBeforeMinute` (today, after the current time).
 *  - An entry of an hour or less is not split unless it has to be; a longer entry is split into at
 *    most three blocks (rule 4).
 *  - A weekday marked unavailable yields no blocks and says so (PLN-126 rule 6).
 *  - A day that cannot hold the minutes the plan asks for is reported as a shortfall in minutes,
 *    not silently shortened (PLN-323 rules 2-3), and blocks never overlap (rule 4).
 */

import type { WeeklyPlan } from '../study-plan'

/** One busy interval of a day, as minutes from local midnight. */
export interface BusyInterval {
  startMinute: number
  endMinute: number
}

/** One day the planner may place into. */
export interface DayCapacity {
  /** Local day key, YYYY-MM-DD. */
  date: string
  /** 0 = Sunday … 6 = Saturday, matching `PlanBlock.day`. */
  weekday: number
  /** Study hours start, minutes from local midnight. `endMinute <= startMinute` = unavailable. */
  startMinute: number
  endMinute: number
  /** Calendar events that block time. Declined and all-day events are the caller's to drop. */
  busy?: BusyInterval[]
  /** Earliest minute that may be used today (the current time, rounded up). */
  notBeforeMinute?: number
}

export interface PlacementOptions {
  /** Free minutes kept after each busy interval. */
  gapMinutes?: number
  /** Blocks shorter than this are not worth placing. */
  minBlockMinutes?: number
  /** PLN-110 rule 4: a long entry is split into at most this many blocks. */
  maxBlocksPerEntry?: number
}

/** One placed block. */
export interface PlacedBlock {
  date: string
  startMinute: number
  endMinute: number
  minutes: number
  /** Course the block serves; null for review / catch-all entries. */
  courseId: number | null
  label: string
}

/** One day's outcome, including the figures a shortfall line needs. */
export interface DayPlacement {
  date: string
  /** Minutes the weekly template asks of this day. */
  requestedMinutes: number
  placedMinutes: number
  /** Minutes the day could not hold; 0 when everything fit. */
  shortfallMinutes: number
  /** True when the day is over what it can hold (PLN-323 rule 3). */
  overCapacity: boolean
  /** True when the day has no study hours at all (PLN-126 rule 6). */
  unavailable: boolean
  blocks: PlacedBlock[]
}

export interface PlacementResult {
  blocks: PlacedBlock[]
  days: DayPlacement[]
  totalRequestedMinutes: number
  totalPlacedMinutes: number
  totalShortfallMinutes: number
}

const DEFAULT_GAP_MINUTES = 0
const DEFAULT_MIN_BLOCK_MINUTES = 5
const DEFAULT_MAX_BLOCKS_PER_ENTRY = 3

/** Free gaps of a day, busy intervals removed and the gap after each one kept. */
function freeGaps(
  day: DayCapacity,
  gapMinutes: number,
): { startMinute: number; endMinute: number }[] {
  const earliest = Math.max(day.startMinute, day.notBeforeMinute ?? day.startMinute)
  const latest = day.endMinute
  if (latest - earliest <= 0) return []

  const busy = (day.busy ?? [])
    .map((b) => ({
      startMinute: Math.max(b.startMinute, earliest),
      endMinute: Math.min(b.endMinute, latest) + gapMinutes,
    }))
    .filter((b) => b.endMinute > b.startMinute && b.startMinute < latest)
    .sort((a, b) => a.startMinute - b.startMinute)

  const gaps: { startMinute: number; endMinute: number }[] = []
  let cursor = earliest
  for (const b of busy) {
    if (b.startMinute > cursor)
      gaps.push({ startMinute: cursor, endMinute: Math.min(b.startMinute, latest) })
    cursor = Math.max(cursor, b.endMinute)
    if (cursor >= latest) break
  }
  if (cursor < latest) gaps.push({ startMinute: cursor, endMinute: latest })
  return gaps.filter((g) => g.endMinute > g.startMinute)
}

/**
 * Piece sizes for one entry: an entry of an hour or less stays in one piece unless the day has no
 * gap that big, and a longer entry is spread over at most `maxBlocks` blocks (PLN-110 rule 4).
 */
function pieceSizes(minutes: number, largestGap: number, maxBlocks: number): number[] {
  if (minutes <= largestGap && minutes <= 60) return [minutes]
  const blocks = Math.max(1, Math.min(maxBlocks, Math.ceil(minutes / Math.max(1, largestGap))))
  const even = Math.ceil(minutes / blocks)
  const pieces: number[] = []
  for (let left = minutes; left > 0; left -= even) pieces.push(Math.min(left, even))
  return pieces.slice(0, maxBlocks)
}

/**
 * Place a weekly template into the given days.
 *
 * Days are independent: a block never moves to another day, because the learner chose the day.
 * Within a day, entries are placed in template order into the free gaps, earliest first.
 */
export function placeWeeklyPlan(
  plan: WeeklyPlan,
  days: readonly DayCapacity[],
  opts: PlacementOptions = {},
): PlacementResult {
  const gapMinutes = Math.max(0, Math.round(opts.gapMinutes ?? DEFAULT_GAP_MINUTES))
  const minBlockMinutes = Math.max(1, Math.round(opts.minBlockMinutes ?? DEFAULT_MIN_BLOCK_MINUTES))
  const maxBlocksPerEntry = Math.max(
    1,
    Math.round(opts.maxBlocksPerEntry ?? DEFAULT_MAX_BLOCKS_PER_ENTRY),
  )

  const placements: DayPlacement[] = []
  const allBlocks: PlacedBlock[] = []

  for (const day of days) {
    const entries = plan.blocks.filter((b) => b.day === day.weekday && b.minutes > 0)
    const requestedMinutes = entries.reduce((n, b) => n + b.minutes, 0)
    const unavailable = day.endMinute - day.startMinute <= 0
    const gaps = unavailable ? [] : freeGaps(day, gapMinutes)
    const blocks: PlacedBlock[] = []
    let placed = 0

    for (const entry of entries) {
      const largestGap = gaps.reduce((n, g) => Math.max(n, g.endMinute - g.startMinute), 0)
      let blocksForEntry = 0
      for (const piece of pieceSizes(entry.minutes, largestGap, maxBlocksPerEntry)) {
        let pieceLeft = piece
        while (pieceLeft > 0 && blocksForEntry < maxBlocksPerEntry) {
          // The largest free gap first: fragmenting a wide gap leaves the narrow ones unusable.
          let gapIndex = -1
          for (let i = 0; i < gaps.length; i++) {
            const room = gaps[i]!.endMinute - gaps[i]!.startMinute
            if (room < minBlockMinutes) continue
            if (gapIndex < 0 || room > gaps[gapIndex]!.endMinute - gaps[gapIndex]!.startMinute) {
              gapIndex = i
            }
          }
          if (gapIndex < 0) break
          const gap = gaps[gapIndex]!
          const minutes = Math.min(pieceLeft, gap.endMinute - gap.startMinute)
          blocks.push({
            date: day.date,
            startMinute: gap.startMinute,
            endMinute: gap.startMinute + minutes,
            minutes,
            courseId: entry.courseId,
            label: entry.label,
          })
          gap.startMinute += minutes
          pieceLeft -= minutes
          placed += minutes
          blocksForEntry += 1
        }
        if (blocksForEntry >= maxBlocksPerEntry) break
      }
    }

    blocks.sort((a, b) => a.startMinute - b.startMinute)
    placements.push({
      date: day.date,
      requestedMinutes,
      placedMinutes: placed,
      shortfallMinutes: Math.max(0, requestedMinutes - placed),
      overCapacity: requestedMinutes > placed,
      unavailable,
      blocks,
    })
    allBlocks.push(...blocks)
  }

  const totalRequestedMinutes = placements.reduce((n, d) => n + d.requestedMinutes, 0)
  const totalPlacedMinutes = placements.reduce((n, d) => n + d.placedMinutes, 0)
  return {
    blocks: allBlocks,
    days: placements,
    totalRequestedMinutes,
    totalPlacedMinutes,
    totalShortfallMinutes: Math.max(0, totalRequestedMinutes - totalPlacedMinutes),
  }
}
