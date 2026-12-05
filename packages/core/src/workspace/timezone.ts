/**
 * The workspace's default timezone (spec 15.63, WTZ-001 to WTZ-003).
 *
 * One setting, `defaultTimezone`, lives in the workspace settings registry, so it is written through
 * the existing audited settings route (old and new zone in the audit entry). This module holds the
 * rules around it: a named zone only (never an offset), fallback-only resolution that names its
 * source, a stated daylight-saving rule, and the two lists the change screen shows before saving.
 * The billing timezone is a separate clock and is never read or moved here (WTZ-001 rule 5).
 */

/** The one line the settings screen shows beside the field (WTZ-001 rule 5). Key for the EN and AR catalogs. */
export const BILLING_CLOCK_NOTE_KEY = 'workspace.timezone.billing_unaffected'

/** Named IANA zone: `Area/Location` or `UTC`. An offset like "+02:00" or "GMT+2" is refused (WTZ-001 rule 2). */
export function isNamedZone(value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (value !== 'UTC' && !/^[A-Za-z][A-Za-z_]*(\/[A-Za-z0-9_+-]+)+$/.test(value)) return false
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })
    return true
  } catch {
    return false
  }
}

export interface ResolvedZone {
  zone: string
  /** Which clock won, so every surface can name it (WTZ-002 rule 2). */
  source: 'own' | 'workspace_default'
}

/** A schedule's own zone always wins; the workspace default is only a fallback (WTZ-002 rule 1). */
export function resolveScheduleZone(input: {
  scheduleZone: string | null | undefined
  workspaceDefault: string
}): ResolvedZone {
  if (input.scheduleZone && isNamedZone(input.scheduleZone)) {
    return { zone: input.scheduleZone, source: 'own' }
  }
  return { zone: input.workspaceDefault, source: 'workspace_default' }
}

/** A person's own zone always wins for what a person sees; the workspace zone is named beside it (WTZ-001 rule 4). */
export function zoneForPerson(input: {
  personZone: string | null | undefined
  workspaceDefault: string
}): { zone: string; workspaceZoneNamed: string; source: 'own' | 'workspace_default' } {
  const own = input.personZone && isNamedZone(input.personZone) ? input.personZone : null
  return {
    zone: own ?? input.workspaceDefault,
    workspaceZoneNamed: input.workspaceDefault,
    source: own ? 'own' : 'workspace_default',
  }
}

function offsetMinutes(zone: string, utcMs: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(utcMs))
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  )
  return Math.round((asUtc - utcMs) / 60000)
}

/**
 * The instant a local wall-clock time means in a named zone (WTZ-002 rule 3).
 *
 * A schedule at 09:00 fires at 09:00 local on both sides of a clock change. The two awkward cases
 * resolve by one stated rule: a time that does not exist (spring forward) fires at the first valid
 * minute after the gap, and a time that happens twice (fall back) fires at its first occurrence.
 */
export function resolveLocalTime(input: { date: string; time: string; zone: string }): {
  instant: string
  note: 'exact' | 'gap_moved_forward' | 'repeated_first_occurrence'
} {
  const [y, mo, d] = input.date.split('-').map(Number)
  const [h, mi] = input.time.split(':').map(Number)
  const wall = Date.UTC(y, mo - 1, d, h, mi)
  // Candidate offsets around the wall time; keep the instants whose local reading equals the wall time.
  const probes = new Set<number>()
  for (const delta of [-24, -12, 0, 12, 24]) {
    probes.add(offsetMinutes(input.zone, wall + delta * 3_600_000))
  }
  const matches = [...probes]
    .map((off) => wall - off * 60000)
    .filter((utc) => offsetMinutes(input.zone, utc) * 60000 === wall - utc)
    .sort((a, b) => a - b)
  if (matches.length === 1) return { instant: new Date(matches[0]).toISOString(), note: 'exact' }
  if (matches.length > 1) {
    return { instant: new Date(matches[0]).toISOString(), note: 'repeated_first_occurrence' }
  }
  // Nonexistent local time: use the offset from before the gap, which lands after the gap.
  const before = offsetMinutes(input.zone, wall - 24 * 3_600_000)
  return { instant: new Date(wall - before * 60000).toISOString(), note: 'gap_moved_forward' }
}

export interface ZoneSchedule {
  id: string
  label: string
  /** Null when the schedule carries no zone of its own and reads the default. */
  zone: string | null
}

export type ZoneChangeDecision =
  | {
      ok: true
      /** Schedules that read the default and will move, from their next fire (WTZ-003 rule 1). */
      shifts: ZoneSchedule[]
      /** Schedules with their own zone: unaffected (WTZ-003 rule 2). */
      unaffected: ZoneSchedule[]
      /** The billing clock is named as unaffected on the screen. */
      billingClockUnaffected: true
      /** Nothing fires retroactively for times that passed under the old reading (WTZ-003 rule 4). */
      catchUp: false
      from: string
      to: string
    }
  | { ok: false; reason: string }

/** What the change screen shows before the owner saves (WTZ-003). */
export function describeZoneChange(input: {
  from: string
  to: string
  schedules: readonly ZoneSchedule[]
}): ZoneChangeDecision {
  if (!isNamedZone(input.to)) {
    return {
      ok: false,
      reason: 'the new default must be a named IANA zone like "Africa/Cairo", not an offset',
    }
  }
  if (input.to === input.from) return { ok: false, reason: 'that is already the workspace default' }
  return {
    ok: true,
    shifts: input.schedules.filter((s) => !s.zone),
    unaffected: input.schedules.filter((s) => !!s.zone),
    billingClockUnaffected: true,
    catchUp: false,
    from: input.from,
    to: input.to,
  }
}
