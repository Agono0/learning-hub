/**
 * Weekly view of what was planned versus done (spec 08 file 18, AMB-1805). Three
 * plain numbers per day, with no grade and no comparison.
 */

export interface DayNumbers {
  day: string
  plannedMinutes: number
  focusedMinutes: number
  completedBlocks: number
  /** Rule 3: sessions with no block are counted and marked. */
  unplannedMinutes: number
}

/** Rule 1 and rule 4: the three numbers, zeros on a day without a plan. */
export function dayNumbers(input: {
  day: string
  plannedMinutes: number
  sessions: { minutes: number; blockId: string | null }[]
  completedBlocks: number
}): DayNumbers {
  const unplanned = input.sessions.filter((session) => session.blockId === null)
  return {
    day: input.day,
    plannedMinutes: input.plannedMinutes,
    focusedMinutes: input.sessions.reduce((sum, session) => sum + session.minutes, 0),
    completedBlocks: input.completedBlocks,
    unplannedMinutes: unplanned.reduce((sum, session) => sum + session.minutes, 0),
  }
}

/** Rule 2: no percentage, no grade, no comparison. */
export function completionPercentage(): null {
  return null
}

export function grade(): null {
  return null
}

/** Rule 3: unplanned minutes are part of the total and marked. */
export function totalIsHonest(numbers: DayNumbers): boolean {
  return numbers.focusedMinutes >= numbers.unplannedMinutes
}

/** Rule 5: the week starts on the user's chosen first day. */
export function weekStart(chosen: number, localeDefault: number): number {
  return chosen >= 0 && chosen <= 6 ? chosen : localeDefault
}

/** A planned block as the week view reads it; the state columns are null until a session writes them. */
export interface WeekViewBlock {
  date: string
  minutes: number
  status?: string | null
  partialSeconds?: number | null
  actualSeconds?: number | null
}

/** A session record as the week view reads it. */
export interface WeekViewSession {
  localDate: string
  focusedSeconds: number
  blockId?: string | null
}

function addDays(key: string, days: number): string {
  const d = new Date(`${key}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * Rules 1 to 5: seven rows from the week's first day, three numbers each. A day with no plan and no
 * session is all zeros, never missing. Focus minutes are summed from stored seconds and rounded
 * once per day, as the stats do, so a day's number matches `/metrics` for that date. Unplanned
 * minutes are the part of the focus total that ran on no block, and they stay inside it.
 */
export function weekView(input: {
  /** Local date key of the week's first day (use `weekStartFor` with the user's first day). */
  firstDay: string
  blocks: readonly WeekViewBlock[]
  sessions: readonly WeekViewSession[]
}): DayNumbers[] {
  const rows: DayNumbers[] = []
  for (let offset = 0; offset < 7; offset++) {
    const day = addDays(input.firstDay, offset)
    const blocks = input.blocks.filter((block) => block.date === day)
    const sessions = input.sessions.filter((session) => session.localDate === day)
    const numbers = dayNumbers({
      day,
      plannedMinutes: blocks.reduce((sum, block) => sum + block.minutes, 0),
      completedBlocks: blocks.filter((block) => block.status === 'done').length,
      sessions: sessions.map((session) => ({
        minutes: session.focusedSeconds / 60,
        blockId: session.blockId ?? null,
      })),
    })
    rows.push({
      ...numbers,
      focusedMinutes: Math.round(numbers.focusedMinutes),
      unplannedMinutes: Math.round(numbers.unplannedMinutes),
    })
  }
  return rows
}
