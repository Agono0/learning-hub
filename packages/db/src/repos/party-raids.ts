/**
 * Party raids (spec 21 SOC-1404) and the result an event ends with (SOC-1406). The rules live in
 * `@learning-hub/core/community`; this file reads and writes `party_raids` and `event_results`, and it
 * refuses a stored state that fails validation instead of repairing it.
 *
 * The member limit is not restated here: every join goes through `joinRaid`, which reads the one
 * constant. A route that wanted a different limit would have to change the rule, not this file.
 */
import { eq } from 'drizzle-orm'
import {
  buildEventResult,
  endRaid,
  isRaidOver,
  joinRaid,
  leaveRaid,
  raidJoinRules,
  raidTotal,
  readPartyRaid,
  type EventResult,
  type PartyRaidRecord,
  type RaidError,
} from '@learning-hub/core/community'
import { getDb, type LearningHubDB } from '../client'
import { eventResults, partyRaids } from '../schema'

export type RaidRepoError =
  RaidError | { code: 'not_found' } | { code: 'invalid_stored_state'; detail: string }

function newRaidId(): string {
  const bytes = new Uint8Array(6)
  globalThis.crypto.getRandomValues(bytes)
  return `raid_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`
}

function nowIso(): string {
  return new Date().toISOString()
}

export function createPartyRaid(input: {
  target: number
  eventId?: string | null
  endsAt?: string | null
  /** The workspace the raid belongs to; defaults to the install's own. */
  workspaceId?: string
  bossName?: string
  bossHp?: number
  database?: LearningHubDB
}): { ok: true; id: string; record: PartyRaidRecord } | { ok: false; error: RaidRepoError } {
  const db = input.database ?? getDb()
  const target = Math.round(input.target)
  if (!Number.isFinite(target) || target <= 0) {
    return {
      ok: false,
      error: { code: 'invalid_state', detail: 'target: must be a positive number' },
    }
  }
  const id = newRaidId()
  const record: PartyRaidRecord = {
    eventId: input.eventId ?? null,
    target,
    endsAt: input.endsAt ?? null,
    state: {
      id,
      bossKey: 'raid',
      bossName: input.bossName ?? 'The raid',
      bossHp: input.bossHp ?? target,
      bossMaxHp: input.bossHp ?? target,
      partyHp: 100,
      partyMaxHp: 100,
      status: 'waiting',
      members: [],
      combatLog: [],
    },
  }
  const parsed = readPartyRaid(record)
  if (!parsed.ok) return { ok: false, error: parsed.error }
  db.insert(partyRaids)
    .values({
      id,
      eventId: record.eventId,
      workspaceId: input.workspaceId ?? 'local',
      stateJson: JSON.stringify(record.state),
      target: record.target,
      endsAt: record.endsAt,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    })
    .run()
  return { ok: true, id, record }
}

/**
 * The workspace a raid belongs to, or null when there is no such raid. A route that serves a member
 * checks a seat in this workspace before it reads the raid, never in the caller's own.
 */
export function getPartyRaidWorkspace(id: string, database?: LearningHubDB): string | null {
  const db = database ?? getDb()
  const row = db
    .select({ workspaceId: partyRaids.workspaceId })
    .from(partyRaids)
    .where(eq(partyRaids.id, id))
    .get()
  return row ? row.workspaceId : null
}

/** Reads a raid, refusing a stored state that fails validation rather than repairing it. */
export function getPartyRaid(
  id: string,
  database?: LearningHubDB,
): { ok: true; record: PartyRaidRecord } | { ok: false; error: RaidRepoError } {
  const db = database ?? getDb()
  const row = db.select().from(partyRaids).where(eq(partyRaids.id, id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  let state: unknown
  try {
    state = JSON.parse(row.stateJson)
  } catch {
    return { ok: false, error: { code: 'invalid_stored_state', detail: 'state_json: not JSON' } }
  }
  const parsed = readPartyRaid({
    eventId: row.eventId,
    target: row.target,
    endsAt: row.endsAt,
    state,
  })
  if (!parsed.ok) {
    return {
      ok: false,
      error: {
        code: 'invalid_stored_state',
        detail: parsed.error.code === 'invalid_state' ? parsed.error.detail : parsed.error.code,
      },
    }
  }
  return { ok: true, record: parsed.record }
}

function writeRecord(record: PartyRaidRecord, database?: LearningHubDB): void {
  const db = database ?? getDb()
  db.update(partyRaids)
    .set({ stateJson: JSON.stringify(record.state), endsAt: record.endsAt, updatedAt: nowIso() })
    .where(eq(partyRaids.id, record.state.id))
    .run()
}

export function joinPartyRaid(
  id: string,
  member: { id: string; alias: string },
  database?: LearningHubDB,
):
  | { ok: true; record: PartyRaidRecord; rules: ReturnType<typeof raidJoinRules> }
  | { ok: false; error: RaidRepoError } {
  const current = getPartyRaid(id, database)
  if (!current.ok) return current
  const joined = joinRaid(current.record, member)
  if (!joined.ok) return { ok: false, error: joined.error }
  writeRecord(joined.record, database)
  return { ok: true, record: joined.record, rules: raidJoinRules(joined.record) }
}

export function leavePartyRaid(
  id: string,
  memberId: string,
  database?: LearningHubDB,
): { ok: true; record: PartyRaidRecord } | { ok: false; error: RaidRepoError } {
  const current = getPartyRaid(id, database)
  if (!current.ok) return current
  const left = leaveRaid(current.record, memberId)
  if (!left.ok) return { ok: false, error: left.error }
  writeRecord(left.record, database)
  return { ok: true, record: left.record }
}

/**
 * Ends the raid and writes the result once. A raid that has already ended keeps its result rather than
 * being recomputed: an ended raid is final.
 */
export function endPartyRaid(
  id: string,
  options: {
    guildXpBefore?: number
    guildXpGained?: number
    at?: string
    database?: LearningHubDB
  } = {},
):
  | { ok: true; record: PartyRaidRecord; result: EventResult | null }
  | { ok: false; error: RaidRepoError } {
  const db = options.database ?? getDb()
  const current = getPartyRaid(id, db)
  if (!current.ok) return current
  const existing = db.select().from(eventResults).where(eq(eventResults.eventId, id)).get()
  const ended = endRaid(current.record, options.at ?? nowIso())
  writeRecord(ended, db)
  // An ended raid keeps the result it already wrote. It is not recomputed: the numbers a member read
  // on the day the event ended stay the numbers, even after a later merge or a rule change.
  if (existing) return { ok: true, record: ended, result: null }
  const result = buildEventResult({
    eventId: id,
    total: raidTotal(ended.state),
    goal: ended.target,
    membersJoined: ended.state.members.length,
    guildXpBefore: options.guildXpBefore ?? 0,
    guildXpGained: options.guildXpGained ?? 0,
  })
  db.insert(eventResults)
    .values({
      eventId: id,
      total: result.total,
      goal: result.goal,
      met: result.met ? 1 : 0,
      membersJoined: result.membersJoined,
      milestoneLevel: result.milestone?.level ?? null,
      bonusPercent: result.bonusPercent,
      computedAt: nowIso(),
    })
    .run()
  return { ok: true, record: ended, result }
}

/** The stored result, if the event has ended. Read-only: a result is never edited. */
export function getEventResult(
  eventId: string,
  database?: LearningHubDB,
): {
  total: number
  goal: number
  met: boolean
  membersJoined: number
  bonusPercent: number
  computedAt: string
} | null {
  const db = database ?? getDb()
  const row = db.select().from(eventResults).where(eq(eventResults.eventId, eventId)).get()
  if (!row) return null
  return {
    total: row.total,
    goal: row.goal,
    met: row.met === 1,
    membersJoined: row.membersJoined,
    bonusPercent: row.bonusPercent,
    computedAt: row.computedAt,
  }
}

/** True when the raid's end time has passed, so a route can end it without its own timer. */
export function raidNeedsEnding(
  id: string,
  at: string = nowIso(),
  database?: LearningHubDB,
): boolean {
  const current = getPartyRaid(id, database)
  return current.ok ? isRaidOver(current.record, at) : false
}
