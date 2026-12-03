/**
 * Membership with an end date (MXP-001, spec 15.107).
 *
 * Access that lapses on its own: a contractor or a visiting teacher whose
 * membership ends on a stated date without anyone remembering to remove them.
 * The rules this module holds:
 *
 * - The date is on the invitation itself, so the person accepts access that
 *   ends knowing it ends (rule 1).
 * - Both sides are warned once before the date - the member a stated number of
 *   days before, the owner the same day (rule 2) - because a lapse that
 *   surprises the owner strands work they thought was staffed.
 * - Extending is one recorded edit; shortening is allowed and warns the member
 *   (rule 3), because cutting access quietly is the ambush in the other
 *   direction.
 * - The lapse is exactly ADX-003's removal (rule 4): work kept under the same
 *   rule, tokens dead, and the audit entry names the cause as the end date
 *   rather than a person.
 * - A lapsed member returns only by a new invite, with their old work intact
 *   (rule 5).
 * - The last owner cannot carry an end date (rule 6, ADX-004).
 */

/** Days before the end date that the member hears about it (rule 2). */
export const END_DATE_WARNING_DAYS = 7

const DAY_MS = 24 * 60 * 60 * 1000

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/** A plain calendar day, `YYYY-MM-DD`, in the workspace's own timezone. */
export type DayKey = string

export function isDayKey(value: string): boolean {
  if (!DAY_KEY.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function daysBetween(from: DayKey, to: DayKey): number {
  const a = new Date(`${from}T00:00:00.000Z`).getTime()
  const b = new Date(`${to}T00:00:00.000Z`).getTime()
  return Math.round((b - a) / DAY_MS)
}

export function addDays(day: DayKey, days: number): DayKey {
  const base = new Date(`${day}T00:00:00.000Z`)
  return new Date(base.getTime() + days * DAY_MS).toISOString().slice(0, 10)
}

export type EndDateDecision =
  | {
      ok: true
      endsAt: DayKey
      /** `set` the first time, `extended` or `shortened` after that (rule 3). */
      change: 'set' | 'extended' | 'shortened'
      audit: {
        action: 'member.end_date.changed'
        from: DayKey | null
        to: DayKey
        cause: 'end-date'
      }
      /** Rule 3: shortening warns the member; extending does not need to. */
      warnsMember: boolean
      warnings: LapseWarnings
    }
  | { ok: false; reason: string }

export interface LapseWarnings {
  /** Day the member hears about the coming lapse. */
  memberOn: DayKey
  /** Day the owner hears. Same day as the member (rule 2). */
  ownerOn: DayKey
  daysBefore: number
}

/**
 * The warning pair for one end date. When the date is closer than the warning
 * window, both warnings go out today rather than being skipped - a warning that
 * arrives after the lapse is not a warning.
 */
export function lapseWarnings(input: {
  endsAt: DayKey
  today: DayKey
  daysBefore?: number
}): LapseWarnings {
  const daysBefore = input.daysBefore ?? END_DATE_WARNING_DAYS
  const scheduled = addDays(input.endsAt, -daysBefore)
  const memberOn = scheduled < input.today ? input.today : scheduled
  return { memberOn, ownerOn: memberOn, daysBefore }
}

/**
 * Set, extend or shorten a member's end date. Owner only. The last owner is
 * refused here, not left to collide with ADX-004 somewhere else (rule 6).
 */
export function decideSetEndDate(input: {
  actorIsOwner: boolean
  targetIsOwner: boolean
  ownerCount: number
  targetEndsAt: DayKey | null
  nextEndsAt: DayKey | null
  today: DayKey
  daysBefore?: number
}): EndDateDecision {
  if (!input.actorIsOwner) {
    return { ok: false, reason: 'only the owner can set or change a membership end date' }
  }
  const next = input.nextEndsAt
  if (next === null) {
    return { ok: false, reason: 'clearing an end date is a different act; pass a date' }
  }
  if (!isDayKey(next)) {
    return { ok: false, reason: 'the end date must be a calendar day (YYYY-MM-DD)' }
  }
  if (daysBetween(input.today, next) <= 0) {
    return {
      ok: false,
      reason: 'the end date must be in the future; remove the member to end access today',
    }
  }
  if (input.targetIsOwner && input.ownerCount <= 1) {
    return {
      ok: false,
      reason: 'the last owner cannot have an end date; make someone else an owner first',
    }
  }
  const previous = input.targetEndsAt
  const change: 'set' | 'extended' | 'shortened' =
    previous === null ? 'set' : daysBetween(previous, next) > 0 ? 'extended' : 'shortened'
  if (previous !== null && previous === next) {
    return { ok: false, reason: 'that is already the end date' }
  }
  return {
    ok: true,
    endsAt: next,
    change,
    audit: { action: 'member.end_date.changed', from: previous, to: next, cause: 'end-date' },
    warnsMember: change === 'shortened',
    warnings: lapseWarnings({ endsAt: next, today: input.today, daysBefore: input.daysBefore }),
  }
}

/**
 * What a lapse does. This is ADX-003's removal, rule for rule (rule 4), and the
 * shape here exists so a caller cannot invent a gentler lapse by accident.
 */
export function lapseEffect(): {
  keepsWork: true
  workRule: 'adx-003-removal'
  tokensRevoked: true
  audit: { action: 'member.lapsed'; cause: 'end-date' }
  rejoin: 'new-invite'
  requiresAnActor: false
} {
  return {
    keepsWork: true,
    workRule: 'adx-003-removal',
    tokensRevoked: true,
    audit: { action: 'member.lapsed', cause: 'end-date' },
    rejoin: 'new-invite',
    requiresAnActor: false,
  }
}

/** Members whose end date has arrived, as of `today`. */
export function membersDueToLapse(
  members: ReadonlyArray<{ id: string; endsAt: DayKey | null }>,
  today: DayKey,
): string[] {
  return members
    .filter((m) => m.endsAt !== null && daysBetween(today, m.endsAt) <= 0)
    .map((m) => m.id)
}

/** Members whose warning is due today, for the sweep. */
export function membersToWarn(
  members: ReadonlyArray<{ id: string; endsAt: DayKey | null }>,
  today: DayKey,
  daysBefore = END_DATE_WARNING_DAYS,
): Array<{ id: string; endsAt: DayKey; forWhom: 'member' | 'owner' }> {
  const out: Array<{ id: string; endsAt: DayKey; forWhom: 'member' | 'owner' }> = []
  for (const m of members) {
    if (m.endsAt === null) continue
    const w = lapseWarnings({ endsAt: m.endsAt, today, daysBefore })
    if (w.memberOn !== today) continue
    out.push(
      { id: m.id, endsAt: m.endsAt, forWhom: 'member' },
      { id: m.id, endsAt: m.endsAt, forWhom: 'owner' },
    )
  }
  return out
}
