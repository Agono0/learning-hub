/**
 * A stored plan block as the focus rules read it (spec 08 file 27, AMB-2702). The rule modules in
 * this folder and in `start/planner-handoff` speak `PlannerBlock`; the planner stores
 * `planned_blocks` rows. This is the one place that turns one into the other, so no component
 * decides what a status or a window means.
 */
import type { PlannerBlock } from '../start/planner-handoff'

/** The fields of a `planned_blocks` row this mapper reads. */
export interface PlannedBlockLike {
  id: number
  /** Local day key, YYYY-MM-DD, in `planningZone`. */
  date: string
  planningZone: string | null
  startMinute: number
  endMinute: number
  minutes: number
  label: string
  status: string | null
}

/** The status a row holds while a session runs on it (F13, written by the start path). */
export const BLOCK_IN_PROGRESS = 'in-progress'

/** Status column to the rule's state: null is planned, 'in-progress' is started. */
export function blockState(status: string | null): PlannerBlock['state'] {
  if (status === BLOCK_IN_PROGRESS) return 'started'
  if (status === 'done') return 'done'
  return 'planned'
}

function zoneParts(ms: number, zone: string): Record<string, number> {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(ms))
  const out: Record<string, number> = {}
  for (const p of parts) if (p.type !== 'literal') out[p.type] = Number(p.value)
  return out
}

/** Milliseconds east of UTC that `zone` is at the instant `ms`. */
function zoneOffsetMs(ms: number, zone: string): number {
  const p = zoneParts(ms, zone)
  const asUtc = Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!)
  return asUtc - Math.floor(ms / 1000) * 1000
}

/**
 * The instant a wall-clock minute of a local day is, in `zone`, as a UTC ISO string; null when the
 * day key or the zone is not usable. The offset is read twice so a minute just after a clock change
 * lands on the right side of it.
 */
export function zonedInstant(date: string, minute: number, zone: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!m || !Number.isFinite(minute)) return null
  try {
    const wall = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, minute)
    let guess = wall - zoneOffsetMs(wall, zone)
    guess = wall - zoneOffsetMs(guess, zone)
    return new Date(guess).toISOString()
  } catch {
    return null
  }
}

/**
 * `PlannedBlockRow` to `PlannerBlock`: the title is the subject, the minutes are the planned length,
 * the window is the block's own day and minutes in the zone that placed it (`fallbackZone`, the
 * reader's own, when the row recorded none), and the state comes from the status column. A block
 * whose zone cannot be read has no window, so nothing warns about a time that cannot be known.
 */
export function plannerBlockFromRow(
  row: PlannedBlockLike,
  opts: { fallbackZone?: string } = {},
): PlannerBlock {
  const zone = row.planningZone ?? opts.fallbackZone ?? null
  const start = zone ? zonedInstant(row.date, row.startMinute, zone) : null
  const end = zone ? zonedInstant(row.date, row.endMinute, zone) : null
  return {
    id: String(row.id),
    subject: row.label === '' ? null : row.label,
    plannedMinutes: row.minutes,
    window: start !== null && end !== null ? { start, end } : null,
    state: blockState(row.status),
  }
}

/** What `/focus?block=<id>&course=<id>&label=<text>` asks for; each half is optional. */
export interface BlockStartQuery {
  blockId: number | null
  /** The subject a session is about: a course id with the label to show, never a name alone. */
  subject: { id: string; label: string } | null
}

/** Longest label carried in a link, so a pasted URL cannot fill the start screen. */
const LABEL_MAX = 120

/**
 * Parse the start link beside `parseHabitStartQuery`. A block id is a positive integer; anything
 * else is no block. A subject needs a course id, and its label is optional (the id stands in when
 * the link carries none, since a label is only what the learner reads).
 */
export function parseBlockStartQuery(
  block: string | null,
  course: string | null,
  label: string | null,
): BlockStartQuery {
  const blockId =
    block !== null && /^\d{1,12}$/.test(block) && Number(block) > 0 ? Number(block) : null
  const id = course?.trim() ?? ''
  const shown = label?.trim().slice(0, LABEL_MAX) ?? ''
  const subject = id !== '' && id.length <= 80 ? { id, label: shown === '' ? id : shown } : null
  return { blockId, subject }
}
