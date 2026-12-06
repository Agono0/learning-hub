/**
 * @file wall-clock-schedule.ts
 * @description OI-C5 (spec 23, original ideas): wall-clock schedules that
 * survive DST and travel (AC-06).
 *
 * A scheduled block stores a local wall time plus an IANA timezone, never a
 * fixed UTC offset. Instants are derived at display and dispatch time from the
 * runtime's timezone database. On a spring-forward day a wall time that does
 * not exist is moved to the next valid time and flagged; on a fall-back day a
 * wall time that occurs twice uses the first occurrence and is flagged. When
 * the device timezone changes, the learner chooses once per schedule whether
 * to keep wall times (a 9 PM habit) or keep instants (a fixed class), and the
 * choice is remembered per block.
 *
 * Pure, no I/O. All zone math goes through Intl, so the tz database is the
 * runtime's and the tzid is reported with every occurrence.
 */

export interface ScheduleBlock {
  id: string
  /** Local wall time, 'HH:mm' 24h. */
  localTime: string
  /** IANA timezone id, e.g. 'Africa/Cairo'. */
  tzid: string
  /** What survives a device timezone change. */
  keepMode: 'wall' | 'instant'
  /** The tz database version the block was created against, when known. */
  createdTzVersion?: string
}

export interface OccurrenceFlags {
  /** The wall time did not exist that day (spring forward); moved forward. */
  nonexistent: boolean
  /** The wall time occurred twice that day (fall back); the first is used. */
  ambiguous: boolean
}

export interface ResolvedOccurrence {
  /** The resolved instant. */
  instant: Date
  /** The wall time actually shown after any move. */
  wallTime: string
  /** The wall time that was requested. */
  requestedWallTime: string
  dateISO: string
  tzid: string
  flags: OccurrenceFlags
}

function wallParts(tzid: string, instant: Date): { dateISO: string; time: string } {
  const dtf = new Intl.DateTimeFormat('en-CA', {
    timeZone: tzid,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  const parts = Object.fromEntries(
    dtf.formatToParts(instant).map((p) => [p.type, p.value] as const),
  )
  const hour = parts.hour === '24' ? '00' : parts.hour!
  return {
    dateISO: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${hour}:${parts.minute}`,
  }
}

/** The zone's offset from UTC, in minutes, at `instant`. */
export function tzOffsetMinutes(tzid: string, instant: Date): number {
  const wall = wallParts(tzid, instant)
  const asUtc = Date.parse(`${wall.dateISO}T${wall.time}:00.000Z`)
  return Math.round((asUtc - instant.getTime()) / 60000)
}

function instantForWall(tzid: string, dateISO: string, time: string, guess: Date): Date {
  const offset = tzOffsetMinutes(tzid, guess)
  return new Date(Date.parse(`${dateISO}T${time}:00.000Z`) - offset * 60000)
}

/**
 * Resolves one occurrence of `localTime` on `dateISO` in `tzid` (AC-06).
 *
 * Candidate instants are computed from offset guesses around the naive reading,
 * so both sides of a transition are considered. A wall time with two valid
 * instants resolves to the first and is flagged 'ambiguous'. A wall time with
 * none is a gap: the occurrence moves to the next valid minute and is flagged
 * 'nonexistent' rather than being silently shifted without a mark.
 */
export function resolveOccurrence(
  tzid: string,
  dateISO: string,
  localTime: string,
): ResolvedOccurrence {
  const naive = new Date(Date.parse(`${dateISO}T${localTime}:00.000Z`))
  const candidates = new Map<number, Date>()
  for (const shiftHours of [-3, -1, 0, 1, 3]) {
    const guess = new Date(naive.getTime() + shiftHours * 3600000)
    const candidate = instantForWall(tzid, dateISO, localTime, guess)
    const wall = wallParts(tzid, candidate)
    if (wall.dateISO === dateISO && wall.time === localTime) {
      candidates.set(candidate.getTime(), candidate)
    }
  }
  const valid = [...candidates.values()].sort((a, b) => a.getTime() - b.getTime())
  if (valid.length > 0) {
    return {
      instant: valid[0]!,
      wallTime: localTime,
      requestedWallTime: localTime,
      dateISO,
      tzid,
      flags: { nonexistent: false, ambiguous: valid.length > 1 },
    }
  }
  // Gap: walk forward minute by minute until the wall time exists again.
  let probe = instantForWall(tzid, dateISO, localTime, naive)
  for (let i = 0; i < 240; i += 1) {
    probe = new Date(probe.getTime() + 60000)
    const wall = wallParts(tzid, probe)
    if (wall.dateISO === dateISO && wall.time >= localTime) {
      return {
        instant: probe,
        wallTime: wall.time,
        requestedWallTime: localTime,
        dateISO,
        tzid,
        flags: { nonexistent: true, ambiguous: false },
      }
    }
  }
  throw new RangeError(`no valid time within 4h of ${dateISO} ${localTime} in ${tzid}`)
}

/** Every occurrence of a daily block between two dates, inclusive. */
export function resolveOccurrences(
  block: ScheduleBlock,
  fromDateISO: string,
  toDateISO: string,
): ResolvedOccurrence[] {
  const out: ResolvedOccurrence[] = []
  const from = Date.parse(`${fromDateISO}T00:00:00.000Z`)
  const to = Date.parse(`${toDateISO}T00:00:00.000Z`)
  for (let day = from; day <= to; day += 86400000) {
    const dateISO = new Date(day).toISOString().slice(0, 10)
    out.push(resolveOccurrence(block.tzid, dateISO, block.localTime))
  }
  return out
}

/** One entry of the per-user timezone change log. */
export interface TzChangeLogEntry {
  fromTz: string
  toTz: string
  decidedMode: 'wall' | 'instant'
  ts: string
}

export function tzChangeLogEntry(
  fromTz: string,
  toTz: string,
  decidedMode: 'wall' | 'instant',
  ts: string,
): TzChangeLogEntry {
  return { fromTz, toTz, decidedMode, ts }
}

/**
 * Applies the learner's one travel choice to a block. 'wall' keeps the habit:
 * 9 PM stays 9 PM in the new zone. 'instant' keeps the moment: the wall time
 * is rewritten so the same instant is hit in the new zone.
 */
export function relocateScheduleBlock(
  block: ScheduleBlock,
  toTzid: string,
  mode: 'wall' | 'instant',
  onDateISO: string,
): ScheduleBlock {
  if (mode === 'wall') return { ...block, tzid: toTzid }
  const occurrence = resolveOccurrence(block.tzid, onDateISO, block.localTime)
  const wall = wallParts(toTzid, occurrence.instant)
  return { ...block, tzid: toTzid, localTime: wall.time }
}

/** The week around a transition, for the preview badge: which days are affected. */
export function dstAffectedDays(
  block: ScheduleBlock,
  weekFromISO: string,
  weekToISO: string,
): ResolvedOccurrence[] {
  return resolveOccurrences(block, weekFromISO, weekToISO).filter(
    (o) => o.flags.nonexistent || o.flags.ambiguous,
  )
}
