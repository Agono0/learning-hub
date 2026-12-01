/**
 * Exam windows in the daily plan (spec 08 AMB-506). Pure rules: which window is
 * running on a day, how much of the day's capacity stays free for everything
 * else, what gets scheduled first, and when the plan goes back to normal.
 *
 * A window defers work and never deletes it (rule 4): everything here returns
 * items, nothing drops them. Dates are local date keys (YYYY-MM-DD), so a window
 * does not move when the machine's zone does.
 */

/** Rule 2: outside exam material is capped at 30 percent unless the user changes it. */
export const DEFAULT_WINDOW_CAPACITY_SPLIT = 0.3

/** Rule 3: a weak topic is never scheduled more than twice in a day. */
export const WEAK_TOPIC_DAILY_LIMIT = 2

export interface PlanWindow {
  id: string
  name: string
  /** First day the window applies, inclusive. */
  fromDate: string
  /** Last day the window applies, inclusive. Rule 5: the exam date itself counts. */
  toDate: string
  examId?: string
  /** Share of the day kept for non exam work, 0 to 1. */
  capacitySplit?: number
  /** Rule 1: a window can be made from an exam date. */
  fromExam?: boolean
}

/** True when a date key falls inside the window, both ends inclusive. */
export function windowCovers(window: PlanWindow, date: string): boolean {
  return date >= window.fromDate && date <= window.toDate
}

/**
 * Rule 5: the mode ends the day after the exam date, so a window that ended is
 * no longer running and the plan is back to normal.
 */
export function windowEnded(window: PlanWindow, date: string): boolean {
  return date > window.toDate
}

/** The windows running on a day. */
export function activeWindows(windows: readonly PlanWindow[], date: string): PlanWindow[] {
  return windows.filter((window) => windowCovers(window, date))
}

export interface MergedWindow extends PlanWindow {
  /** Ids of the windows folded into this one, when more than one overlapped. */
  mergedFrom: string[]
}

/**
 * Rule 6: overlapping windows become one, with the earlier start and the later
 * end, and the result names the merge so the plan can say it happened. The order
 * of the input never changes the answer: windows are sorted by start, then by id.
 * The tighter split wins, so a merge never hands exam material more room than one
 * of the windows it came from asked for.
 */
export function mergeWindows(windows: readonly PlanWindow[]): MergedWindow[] {
  const sorted = [...windows].sort(
    (a, b) => a.fromDate.localeCompare(b.fromDate) || a.id.localeCompare(b.id),
  )
  const merged: MergedWindow[] = []
  for (const window of sorted) {
    const last = merged[merged.length - 1]
    if (last && window.fromDate <= last.toDate) {
      last.toDate = window.toDate > last.toDate ? window.toDate : last.toDate
      last.mergedFrom.push(window.id)
      const split = window.capacitySplit ?? DEFAULT_WINDOW_CAPACITY_SPLIT
      const current = last.capacitySplit ?? DEFAULT_WINDOW_CAPACITY_SPLIT
      last.capacitySplit = Math.min(current, split)
      continue
    }
    merged.push({
      ...window,
      capacitySplit: window.capacitySplit ?? DEFAULT_WINDOW_CAPACITY_SPLIT,
      mergedFrom: [window.id],
    })
  }
  return merged
}

/** Rule 2: how many minutes of the day stay free for non exam work. */
export function nonExamCapacity(
  dayMinutes: number,
  split: number = DEFAULT_WINDOW_CAPACITY_SPLIT,
): number {
  const share = Math.max(0, Math.min(1, split))
  return Math.floor(Math.max(0, dayMinutes) * share)
}

export interface WindowItem {
  id: string
  minutes: number
  /** True for exam material. */
  exam?: boolean
  /** True for a weak topic from the readiness data (rule 3). */
  weakTopic?: boolean
}

export interface WindowPlan {
  /** What runs today, weak topics first and exam material next. */
  scheduled: WindowItem[]
  /** Rule 4: what is deferred, never deleted. */
  deferred: WindowItem[]
  /** Weak topics held back by the twice-a-day rule (rule 3). */
  cappedWeakTopics: string[]
  /** Rule 7: true when the window has no exam material to work with. */
  needsMaterial: boolean
}

/**
 * Rule 3: weak topics first, then the rest of the exam material, then everything
 * else up to the split. A topic is never scheduled more than twice in a day, and
 * the rest is deferred with its id kept so the deferral can be recorded.
 */
export function planWindowDay(
  items: readonly WindowItem[],
  dayMinutes: number,
  split: number = DEFAULT_WINDOW_CAPACITY_SPLIT,
): WindowPlan {
  const cap = Math.max(0, dayMinutes)
  const nonExamAllowance = nonExamCapacity(cap, split)
  const examMaterial = items.filter((item) => item.exam)
  const weak = examMaterial.filter((item) => item.weakTopic)
  const otherExam = examMaterial.filter((item) => !item.weakTopic)
  const rest = items.filter((item) => !item.exam)

  const scheduled: WindowItem[] = []
  const deferred: WindowItem[] = []
  const cappedWeakTopics: string[] = []
  let used = 0
  let weakCount = 0
  let otherUsed = 0

  for (const item of [...weak, ...otherExam]) {
    if (item.weakTopic) {
      if (weakCount >= WEAK_TOPIC_DAILY_LIMIT) {
        cappedWeakTopics.push(item.id)
        deferred.push(item)
        continue
      }
      weakCount += 1
    }
    if (used + item.minutes > cap) {
      deferred.push(item)
      continue
    }
    used += item.minutes
    scheduled.push(item)
  }

  for (const item of rest) {
    if (otherUsed + item.minutes > nonExamAllowance) {
      deferred.push(item)
      continue
    }
    otherUsed += item.minutes
    scheduled.push(item)
  }

  return { scheduled, deferred, cappedWeakTopics, needsMaterial: examMaterial.length === 0 }
}
