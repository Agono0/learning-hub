/**
 * Exam window mode (spec 08.05, AMB-506).
 *
 * A window is a named date range around an exam. Inside it the plan leans toward exam material,
 * protects review of weak topics, and puts everything else off to a later day - it never deletes a
 * task, and it ends on the exam date and hands the plan back the next morning.
 *
 * Three invariants the tests hold:
 * - Nothing is deleted by a window. Work outside the window comes back in `deferred` with the day it
 *   moved to, and the caller records that deferral (rule 4).
 * - Overlapping windows merge with the earlier start and the later end, and the merge is named, so
 *   two exams in one week do not halve each other (rule 6).
 * - A weak topic is never scheduled more than twice in one day (rule 3).
 */

/** The share of a day's minutes that non-exam work keeps by default inside a window (rule 2). */
export const DEFAULT_OTHER_CAPACITY = 0.3

/** How many times one weak topic may appear in a single day (rule 3). */
export const MAX_TOPIC_SLOTS_PER_DAY = 2

export interface PlanWindow {
  id: string
  name: string
  /** First day, inclusive, YYYY-MM-DD. */
  from: string
  /** Last day, inclusive. For a window made from an exam this is the exam date (rule 5). */
  to: string
  examId?: string | null
  /** Share of the day non-exam work keeps, 0 to 1. Absent means DEFAULT_OTHER_CAPACITY. */
  capacitySplit?: number
}

export interface WindowMerge {
  ids: string[]
  from: string
  to: string
  /** The name the plan shows for the merged window (rule 6). */
  name: string
}

export interface WindowMergeResult {
  windows: PlanWindow[]
  merges: WindowMerge[]
}

function overlaps(a: PlanWindow, b: PlanWindow): boolean {
  return a.from <= b.to && b.from <= a.to
}

/**
 * Merge overlapping windows (rule 6). Windows are sorted by start then id, so the same set always
 * produces the same result, and a merged window keeps the earliest start, the latest end and a name
 * that lists both sides of the merge in that same order.
 */
export function mergeWindows(windows: readonly PlanWindow[]): WindowMergeResult {
  const sorted = [...windows].sort((a, b) =>
    a.from < b.from ? -1 : a.from > b.from ? 1 : a.id.localeCompare(b.id),
  )
  const out: PlanWindow[] = []
  const merges: WindowMerge[] = []

  for (const window of sorted) {
    const current = out[out.length - 1]
    if (current && overlaps(current, window)) {
      const from = current.from < window.from ? current.from : window.from
      const to = current.to > window.to ? current.to : window.to
      const previousIds = (current as PlanWindow & { ids?: string[] }).ids ?? [current.id]
      const ids = [...new Set([...previousIds, window.id])]
      const name = `${current.name} + ${window.name}`
      const merged: PlanWindow & { ids?: string[] } = {
        ...current,
        id: ids.join('+'),
        name,
        from,
        to,
        // The tighter of the two splits wins, so merging never loosens a limit the learner set.
        capacitySplit: Math.min(
          current.capacitySplit ?? DEFAULT_OTHER_CAPACITY,
          window.capacitySplit ?? DEFAULT_OTHER_CAPACITY,
        ),
        examId: current.examId ?? window.examId ?? null,
        ids,
      }
      out[out.length - 1] = merged
      merges.push({ ids, from, to, name })
      continue
    }
    out.push({ ...window })
  }

  return { windows: out, merges }
}

/** The window that covers a date, or null. Both ends are inclusive (rule 5). */
export function windowFor(date: string, windows: readonly PlanWindow[]): PlanWindow | null {
  return windows.find((w) => date >= w.from && date <= w.to) ?? null
}

/** Where a date stands against a window: before it, inside it, or after the last day. */
export function windowState(date: string, window: PlanWindow): 'before' | 'active' | 'ended' {
  if (date < window.from) return 'before'
  if (date > window.to) return 'ended'
  return 'active'
}

/** The share non-exam work keeps, clamped to 0..1 with the default when unset (rule 2). */
export function capacitySplit(window: PlanWindow | null): number {
  if (!window) return 1
  const value = window.capacitySplit ?? DEFAULT_OTHER_CAPACITY
  if (!Number.isFinite(value)) return DEFAULT_OTHER_CAPACITY
  return Math.min(1, Math.max(0, value))
}

/** How a day's minutes divide inside a window, in whole minutes. */
export function splitMinutes(
  totalMinutes: number,
  window: PlanWindow | null,
): {
  examMinutes: number
  otherMinutes: number
} {
  const total = Math.max(0, Math.round(totalMinutes))
  if (!window) return { examMinutes: 0, otherMinutes: total }
  const other = Math.round(total * capacitySplit(window))
  return { examMinutes: total - other, otherMinutes: other }
}

/** One planned item a window may move. */
export interface WindowItem {
  id: string
  minutes: number
  /** True when the item serves the exam the window is about. */
  examMaterial: boolean
  /** Set for events and meals, which a window never moves. */
  fixed?: boolean
}

export interface WindowResult {
  /** Items that stay on the day, in their original order. */
  kept: string[]
  /** Items moved off the day, with the day they moved to and why (rule 4). */
  deferred: { id: string; to: string; reason: 'capacity' | 'not-exam-material' }[]
}

/**
 * Apply a window to one day (rules 2 and 4). Fixed items always stay. Exam material is kept first,
 * then other work up to the capacity share; everything else is deferred to the day after the window,
 * which is where the plan resumes, and the deferral is named so the caller can record it.
 */
export function applyWindow(
  items: readonly WindowItem[],
  window: PlanWindow | null,
  dayMinutes: number,
): WindowResult {
  if (!window) return { kept: items.map((i) => i.id), deferred: [] }

  const { otherMinutes } = splitMinutes(dayMinutes, window)
  let otherLeft = otherMinutes
  const kept: string[] = []
  const deferred: WindowResult['deferred'] = []
  const resumeDay = addDays(window.to, 1)

  for (const item of items) {
    if (item.fixed) {
      kept.push(item.id)
      continue
    }
    if (item.examMaterial) {
      kept.push(item.id)
      continue
    }
    if (item.minutes <= otherLeft) {
      otherLeft -= item.minutes
      kept.push(item.id)
      continue
    }
    deferred.push({
      id: item.id,
      to: resumeDay,
      reason: otherLeft > 0 ? 'capacity' : 'not-exam-material',
    })
  }

  return { kept, deferred }
}

/** One weak topic the window should protect, weakest first. */
export interface WeakTopic {
  id: string
  /** 0 is the weakest. */
  readiness: number
}

/**
 * Order the weak topics for the day, weakest first, with no topic more than
 * MAX_TOPIC_SLOTS_PER_DAY times (rule 3). Ties go to the id so the same readiness always gives the
 * same day.
 */
export function weakTopicOrder(
  topics: readonly WeakTopic[],
  slots: number,
  maxPerTopic: number = MAX_TOPIC_SLOTS_PER_DAY,
): string[] {
  const sorted = [...topics].sort((a, b) => a.readiness - b.readiness || a.id.localeCompare(b.id))
  const used = new Map<string, number>()
  const order: string[] = []
  let placed = false
  while (order.length < Math.max(0, slots) && sorted.length > 0) {
    placed = false
    for (const topic of sorted) {
      const count = used.get(topic.id) ?? 0
      if (count >= Math.max(1, maxPerTopic)) continue
      used.set(topic.id, count + 1)
      order.push(topic.id)
      placed = true
      if (order.length >= slots) break
    }
    if (!placed) break
  }
  return order
}

/** A window with no exam material cannot do its job, so the plan says so and offers an import (rule 7). */
export function windowWarning(
  window: PlanWindow | null,
  examMaterialCount: number,
): 'no-exam-material' | null {
  if (!window) return null
  return examMaterialCount > 0 ? null : 'no-exam-material'
}

/** YYYY-MM-DD plus days, in UTC so a month end cannot skip a day. */
function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}
