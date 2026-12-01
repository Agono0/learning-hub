/**
 * Habit adherence statistics and export (AMB-305).
 *
 * Adherence is completed scheduled days over scheduled days, with paused days
 * excluded, shown as a percentage beside the counts it came from. A habit younger
 * than seven days says "not enough data" instead of a misleading 100 percent. A
 * trend compares the window with the one before it and says when the difference
 * is within noise. The longest streak is recomputed from the stored entries, so a
 * data fix corrects it. Statistics stay on the device unless the user exports or
 * turns sync on.
 */

export const STATS_WINDOWS = [7, 30, 90] as const
export type StatsWindow = (typeof STATS_WINDOWS)[number]

/** A difference smaller than this is reported as within noise (rule 3). */
export const NOISE_POINTS = 5

export const NOT_ENOUGH_DATA_KEY = 'ambient.habits.stats.not-enough-data'

export interface AdherenceInput {
  window: StatsWindow
  /** Scheduled days in the window, paused days already removed. */
  scheduledDays: readonly string[]
  completedDays: readonly string[]
  /** Days the habit has existed, used for the young habit rule. */
  habitAgeDays: number
}

export interface Adherence {
  window: StatsWindow
  percent: number | null
  completed: number
  scheduled: number
  notEnoughData: boolean
  messageKey: string | null
}

/** Adherence for one window (rules 1 and 2). */
export function adherence(input: AdherenceInput): Adherence {
  const scheduled = new Set(input.scheduledDays).size
  const completed = new Set(input.completedDays.filter((d) => input.scheduledDays.includes(d))).size
  if (input.habitAgeDays < STATS_WINDOWS[0]) {
    return {
      window: input.window,
      percent: null,
      completed,
      scheduled,
      notEnoughData: true,
      messageKey: NOT_ENOUGH_DATA_KEY,
    }
  }
  if (scheduled === 0) {
    return {
      window: input.window,
      percent: null,
      completed,
      scheduled,
      notEnoughData: false,
      messageKey: null,
    }
  }
  return {
    window: input.window,
    percent: Math.round((completed / scheduled) * 100),
    completed,
    scheduled,
    notEnoughData: false,
    messageKey: null,
  }
}

export type Trend = 'up' | 'down' | 'within-noise'

/** The trend between two adherence values, with the noise threshold applied (rule 3). */
export function trend(current: number, previous: number): { trend: Trend; delta: number } {
  const delta = current - previous
  if (Math.abs(delta) < NOISE_POINTS) return { trend: 'within-noise', delta }
  return { trend: delta > 0 ? 'up' : 'down', delta }
}

/** The longest streak recomputed from entries, never from a stored counter (rule 4). */
export function longestStreak(
  scheduledDays: readonly string[],
  completedDays: readonly string[],
): number {
  const completed = new Set(completedDays)
  let longest = 0
  let run = 0
  for (const day of [...scheduledDays].sort()) {
    if (completed.has(day)) {
      run += 1
      longest = Math.max(longest, run)
    } else {
      run = 0
    }
  }
  return longest
}

/** CSV with one row per entry (rule 5). */
export const HABIT_CSV_COLUMNS = ['habit', 'local_date', 'state', 'value', 'source'] as const

export interface HabitEntryRow {
  habit: string
  localDate: string
  state: string
  value: string
  source: string
}

export function habitCsv(rows: readonly HabitEntryRow[]): string {
  const escape = (value: string): string =>
    /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
  return [
    HABIT_CSV_COLUMNS.join(','),
    ...rows.map((row) =>
      [row.habit, row.localDate, row.state, row.value, row.source].map(escape).join(','),
    ),
  ].join('\n')
}

/** Statistics stay on the device unless the user exports or enables sync (rule 6). */
export function statsStayLocal(opts: { exported: boolean; syncEnabled: boolean }): {
  leavesDevice: boolean
} {
  return { leavesDevice: opts.exported || opts.syncEnabled }
}

/** Deleting a habit trashes its entries for thirty days, and the trash entry is named (rule 7). */
export function deleteHabit(name: string): { trashDays: 30; trashEntryName: string } {
  return { trashDays: 30, trashEntryName: `${name} (deleted)` }
}
