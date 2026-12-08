/**
 * Party raids (spec 21 SOC-1404): a small event with a stated member limit and a shared target. Pure
 * rules, no I/O and no clock of its own - every time arrives as an argument.
 *
 * The limit is one exported constant that every caller reads: the page that states it before a join,
 * the join that refuses beyond it, and the tests. A limit written twice is a limit that disagrees with
 * itself the first time someone changes one of them.
 *
 * A raid is the existing `partyRaidStateSchema` from `online/index.ts` plus the event link, the target
 * and the end time, rather than a second model of the same thing. A stored state that fails validation
 * is refused on read instead of being repaired into something nobody wrote.
 */
import { partyRaidStateSchema, type PartyRaidMember, type PartyRaidState } from '../online/index'

/** The member limit a raid states before anyone joins (spec SOC-1404 rule 2, proposal 8). */
export const PARTY_RAID_MEMBER_LIMIT = 8

/** The stored shape: the raid state the app already knows, plus the event link, target and end time. */
export interface PartyRaidRecord {
  /** The calendar event this raid belongs to, or null for a raid with no event. */
  eventId: string | null
  /** The shared target the members are working towards. */
  target: number
  /** When the raid closes, or null for one that closes only when its state says so. */
  endsAt: string | null
  /** The raid state itself, validated by `partyRaidStateSchema`. */
  state: PartyRaidState
}

/** One validation problem: the field, and what is wrong with it. */
export interface PartyRaidIssue {
  path: readonly PropertyKey[]
  message: string
}

export type PartyRaidParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: PartyRaidIssue[] } }

/**
 * What every caller used on this schema: `parse` returns the value or throws,
 * `safeParse` returns the issues. A zod schema satisfies this shape
 * structurally, so a caller can pass either.
 */
export interface PartyRaidValidator<T> {
  parse(raw: unknown): T
  safeParse(raw: unknown): PartyRaidParseResult<T>
}

/**
 * The part of a nested schema this record composes: its `safeParse`. The raid
 * state is still a zod schema in `online/index.ts`, which waits on its own
 * callers, so the record has to accept either kind of field.
 */
interface FieldSchema<T> {
  safeParse(
    raw: unknown,
  ):
    | { success: true; data: T }
    | {
        success: false
        error: { issues: readonly { path: readonly PropertyKey[]; message: string }[] }
      }
}

type Checked<T> = { ok: true; data: T } | { ok: false; issues: PartyRaidIssue[] }

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

/** A nullable string: `null` is a value here, `undefined` is not. */
function nullableText(value: unknown, path: readonly PropertyKey[]): PartyRaidIssue[] {
  if (value === null) return []
  if (typeof value !== 'string') return [{ path, message: 'Expected a string or null' }]
  return []
}

/** Run the raid state schema and re-root its issues under this field's path. */
function field<T>(schema: FieldSchema<T>, raw: unknown, path: readonly PropertyKey[]): Checked<T> {
  const result = schema.safeParse(raw)
  if (result.success) return { ok: true, data: result.data }
  return {
    ok: false,
    issues: result.error.issues.map((issue) => ({
      path: [...path, ...issue.path],
      message: issue.message,
    })),
  }
}

/**
 * The record schema, written out: the event link and the end time default to
 * null, the target is a positive integer, and the state is whatever the raid
 * state schema accepts.
 */
function checkRecord(raw: unknown, path: readonly PropertyKey[]): Checked<PartyRaidRecord> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: PartyRaidIssue[] = []
  const eventId =
    raw.eventId === undefined ? null : raw.eventId
  if (raw.eventId !== undefined) {
    issues.push(...nullableText(raw.eventId, [...path, 'eventId']))
  }
  const target = raw.target
  if (typeof target !== 'number' || Number.isNaN(target)) {
    issues.push({ path: [...path, 'target'], message: 'Expected a number' })
  } else if (!Number.isInteger(target)) {
    issues.push({ path: [...path, 'target'], message: 'Expected an integer' })
  } else if (target <= 0) {
    issues.push({ path: [...path, 'target'], message: 'Number must be greater than 0' })
  }
  if (raw.endsAt !== undefined) {
    issues.push(...nullableText(raw.endsAt, [...path, 'endsAt']))
  }
  const state = field(partyRaidStateSchema, raw.state, [...path, 'state'])
  if (!state.ok) issues.push(...state.issues)
  if (issues.length > 0 || !state.ok) return { ok: false, issues }
  return {
    ok: true,
    data: {
      eventId: eventId as string | null,
      target: target as number,
      endsAt: (raw.endsAt === undefined ? null : raw.endsAt) as string | null,
      state: state.data,
    },
  }
}

export const partyRaidRecordSchema: PartyRaidValidator<PartyRaidRecord> = {
  parse(raw: unknown): PartyRaidRecord {
    const result = checkRecord(raw, [])
    if (!result.ok) {
      const detail = result.issues
        .map((issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`)
        .join('; ')
      throw new Error(detail)
    }
    return result.data
  },
  safeParse(raw: unknown): PartyRaidParseResult<PartyRaidRecord> {
    const result = checkRecord(raw, [])
    return result.ok
      ? { success: true, data: result.data }
      : { success: false, error: { issues: result.issues } }
  },
}

export type RaidError =
  | { code: 'raid_full'; limit: number }
  | { code: 'already_joined' }
  | { code: 'not_joined' }
  | { code: 'raid_ended'; status: 'victory' | 'defeat' }
  | { code: 'not_leader_action' }
  | { code: 'invalid_state'; detail: string }

/** What a raid page states before anyone joins: the limit, the target and the end time. */
export interface RaidJoinRules {
  limit: number
  joined: number
  placesLeft: number
  /** False once the limit is reached or the raid has ended. */
  open: boolean
  target: number
  total: number
  remaining: number
  endsAt: string | null
  status: PartyRaidState['status']
}

const ended = (status: PartyRaidState['status']) => status === 'victory' || status === 'defeat'

/** The raid's group total is the damage its members have done, never a per-member ranking. */
export function raidTotal(state: PartyRaidState): number {
  return state.members.reduce((sum, member) => sum + member.damageDealt, 0)
}

export function raidJoinRules(record: PartyRaidRecord): RaidJoinRules {
  const joined = record.state.members.length
  const total = raidTotal(record.state)
  return {
    limit: PARTY_RAID_MEMBER_LIMIT,
    joined,
    placesLeft: Math.max(0, PARTY_RAID_MEMBER_LIMIT - joined),
    open: joined < PARTY_RAID_MEMBER_LIMIT && !ended(record.state.status),
    target: record.target,
    total,
    remaining: Math.max(0, record.target - total),
    endsAt: record.endsAt,
    status: record.state.status,
  }
}

/**
 * Adds a member if there is a place. A join beyond the limit is refused with the limit named, so the
 * caller can say "8" rather than "full". A member who is already in is refused rather than doubled.
 */
export function joinRaid(
  record: PartyRaidRecord,
  member: { id: string; alias: string },
): { ok: true; record: PartyRaidRecord } | { ok: false; error: RaidError } {
  if (ended(record.state.status)) {
    return { ok: false, error: { code: 'raid_ended', status: record.state.status } }
  }
  if (record.state.members.some((existing) => existing.id === member.id)) {
    return { ok: false, error: { code: 'already_joined' } }
  }
  if (record.state.members.length >= PARTY_RAID_MEMBER_LIMIT) {
    return { ok: false, error: { code: 'raid_full', limit: PARTY_RAID_MEMBER_LIMIT } }
  }
  const next: PartyRaidMember = {
    id: member.id,
    alias: member.alias,
    damageDealt: 0,
    isAlive: true,
  }
  return {
    ok: true,
    record: {
      ...record,
      state: { ...record.state, members: [...record.state.members, next] },
    },
  }
}

/**
 * A member who leaves frees their place. The freed place is not offered to anyone in particular: the
 * next join takes it in join order, which is what `joinRaid` already does.
 */
export function leaveRaid(
  record: PartyRaidRecord,
  memberId: string,
): { ok: true; record: PartyRaidRecord } | { ok: false; error: RaidError } {
  if (!record.state.members.some((member) => member.id === memberId)) {
    return { ok: false, error: { code: 'not_joined' } }
  }
  return {
    ok: true,
    record: {
      ...record,
      state: {
        ...record.state,
        members: record.state.members.filter((member) => member.id !== memberId),
      },
    },
  }
}

/**
 * A leader may start and end a raid and nothing else. There is no removal: the leader has no power
 * over a member beyond those two actions (spec SOC-1404 rule 6).
 */
export const RAID_LEADER_ACTIONS = ['start', 'end'] as const
export type RaidLeaderAction = (typeof RAID_LEADER_ACTIONS)[number]

export function leaderAction(
  action: string,
): { ok: true; action: RaidLeaderAction } | { ok: false; error: RaidError } {
  return (RAID_LEADER_ACTIONS as readonly string[]).includes(action)
    ? { ok: true, action: action as RaidLeaderAction }
    : { ok: false, error: { code: 'not_leader_action' } }
}

/**
 * Ends the raid. An unmet target is stated plainly and changes nothing else: no penalty, no lost
 * points, no mark on any member's record (spec SOC-1404 rule 7).
 */
export function endRaid(record: PartyRaidRecord, endedAt: string): PartyRaidRecord {
  const total = raidTotal(record.state)
  return {
    ...record,
    endsAt: record.endsAt ?? endedAt,
    state: {
      ...record.state,
      status: total >= record.target ? 'victory' : 'defeat',
    },
  }
}

/** Whether the raid has reached its end time, so the caller ends it without a timer of its own. */
export function isRaidOver(record: PartyRaidRecord, now: string): boolean {
  if (ended(record.state.status)) return true
  return record.endsAt !== null && now >= record.endsAt
}

/**
 * Reads a stored raid. A state that fails validation is refused with the failing field named, not
 * repaired: a repaired state is a state nobody wrote.
 */
export function readPartyRaid(
  raw: unknown,
): { ok: true; record: PartyRaidRecord } | { ok: false; error: RaidError } {
  const parsed = partyRaidRecordSchema.safeParse(raw)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    const detail = first ? `${first.path.join('.') || 'state'}: ${first.message}` : 'state'
    return { ok: false, error: { code: 'invalid_state', detail } }
  }
  return { ok: true, record: parsed.data }
}

/** The raid page's target bar, in whole percent, and null when the target is zero (never a divide by zero). */
export function raidTargetPercent(record: PartyRaidRecord): number | null {
  if (record.target <= 0) return null
  return Math.min(100, Math.round((raidTotal(record.state) / record.target) * 100))
}
