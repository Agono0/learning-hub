/**
 * LMS-288 — turning a course's time estimates into plan blocks.
 *
 * A course carries minutes the AUTHOR typed per lesson (`estMinutes`) and a content-size reference
 * (`timeReferences`). This module lays the lessons still to do, in course order, into study days
 * with a minutes budget. It is pure and writes nothing.
 *
 * Rules:
 *  1. Lessons are placed in course order and a finished lesson is skipped.
 *  2. A lesson with an author time uses it. A lesson without one uses the reference time and the
 *     block says so, so the screen can mark the number as a guess from the content size.
 *  3. When the author time is far from the reference (more than `farFactor` either way) the block
 *     is flagged. The author time is still the one placed: the flag asks, it does not overrule.
 *  4. A lesson longer than one day's budget is split across days, never shortened. Each part says
 *     which part of how many it is.
 *  5. Days with a zero budget are skipped. When the days run out, the lessons that did not fit are
 *     returned as `unplaced` with the minutes missing, not dropped.
 */
import type { LhcfCourse } from '../curriculum/lhcf/schema'
import { DEFAULT_TIME_MODEL, timeReferences, type TimeModel } from '../curriculum/authoring/time'

export type EstimateSource = 'author' | 'reference'

export interface EstimateDay {
  /** Local day key, YYYY-MM-DD. */
  date: string
  /** Minutes this day can take for this course. 0 or less means no study. */
  budgetMinutes: number
}

export interface EstimateBlock {
  date: string
  lessonSlug: string
  moduleSlug: string
  minutes: number
  source: EstimateSource
  /** 1-based part and total parts when a lesson was split across days. */
  part: { index: number; of: number } | null
  /** `true` when the author time is far from the content-size reference. */
  farOff: boolean
}

export interface UnplacedLesson {
  lessonSlug: string
  minutesMissing: number
}

export interface EstimatePlan {
  blocks: EstimateBlock[]
  unplaced: UnplacedLesson[]
  /** Total minutes placed and total minutes still unplaced. */
  placedMinutes: number
  unplacedMinutes: number
  /** Lessons whose minutes came from the content reference, not the author. */
  referenceCount: number
  doneSkipped: number
}

export const DEFAULT_FAR_FACTOR = 2

export interface EstimateOptions {
  completed?: ReadonlySet<string>
  model?: TimeModel
  farFactor?: number
}

/** Minutes for each lesson still to do, in course order, with where the number came from. */
export function lessonEstimates(
  course: LhcfCourse,
  opts: EstimateOptions = {},
): {
  lessonSlug: string
  moduleSlug: string
  minutes: number
  source: EstimateSource
  farOff: boolean
}[] {
  const refs = new Map(
    timeReferences(course, opts.model ?? DEFAULT_TIME_MODEL).map((r) => [r.lessonSlug, r]),
  )
  const far = Math.max(1.01, opts.farFactor ?? DEFAULT_FAR_FACTOR)
  const out: ReturnType<typeof lessonEstimates> = []
  for (const m of course.modules)
    for (const l of m.lessons) {
      if (opts.completed?.has(l.slug)) continue
      const ref = refs.get(l.slug)
      const author = l.estMinutes
      const hasAuthor = typeof author === 'number' && Number.isFinite(author) && author > 0
      const referenceMinutes = Math.max(1, Math.round(ref?.referenceMinutes ?? 1))
      const minutes = hasAuthor ? Math.round(author) : referenceMinutes
      const ratio = hasAuthor ? minutes / referenceMinutes : 1
      out.push({
        lessonSlug: l.slug,
        moduleSlug: m.slug,
        minutes,
        source: hasAuthor ? 'author' : 'reference',
        farOff: hasAuthor && (ratio > far || ratio < 1 / far),
      })
    }
  return out
}

export function planFromEstimates(
  course: LhcfCourse,
  days: readonly EstimateDay[],
  opts: EstimateOptions = {},
): EstimatePlan {
  const done = opts.completed ?? new Set<string>()
  const lessons = lessonEstimates(course, opts)
  const doneSkipped = course.modules.reduce(
    (n, m) => n + m.lessons.filter((l) => done.has(l.slug)).length,
    0,
  )
  const usable = days
    .map((d) => ({ ...d, left: Math.max(0, Math.floor(d.budgetMinutes)) }))
    .filter((d) => d.left > 0)
  const blocks: EstimateBlock[] = []
  const unplaced: UnplacedLesson[] = []
  let di = 0
  for (const les of lessons) {
    // How many parts will this lesson need? Count against the days that are left from here.
    let need = les.minutes
    const pieces: { date: string; minutes: number }[] = []
    let probe = di
    let probeLeft = usable[probe]?.left ?? 0
    while (need > 0 && probe < usable.length) {
      const take = Math.min(need, probeLeft)
      if (take > 0) pieces.push({ date: usable[probe]!.date, minutes: take })
      need -= take
      probeLeft -= take
      if (probeLeft === 0) {
        probe += 1
        probeLeft = usable[probe]?.left ?? 0
      }
    }
    for (const p of pieces) {
      const day = usable[di]!
      day.left -= p.minutes
      if (day.left === 0) di += 1
    }
    pieces.forEach((p, i) =>
      blocks.push({
        date: p.date,
        lessonSlug: les.lessonSlug,
        moduleSlug: les.moduleSlug,
        minutes: p.minutes,
        source: les.source,
        part: pieces.length > 1 ? { index: i + 1, of: pieces.length } : null,
        farOff: les.farOff,
      }),
    )
    if (need > 0) unplaced.push({ lessonSlug: les.lessonSlug, minutesMissing: need })
  }
  return {
    blocks,
    unplaced,
    placedMinutes: blocks.reduce((n, b) => n + b.minutes, 0),
    unplacedMinutes: unplaced.reduce((n, u) => n + u.minutesMissing, 0),
    referenceCount: lessons.filter((l) => l.source === 'reference').length,
    doneSkipped,
  }
}
