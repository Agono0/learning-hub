/**
 * Social rate limits (spec SOC-503). Rules live in `@learning-hub/core/moderation`; this file keeps
 * the hourly counters and the 24 hour lifts a moderator grants with a reason. Reading, reviews and
 * study activity never touch these counters, so a social limit cannot slow learning.
 */
import { and, eq } from 'drizzle-orm'
import {
  SOCIAL_ACTIONS,
  WINDOW_MS,
  checkLimit,
  liftActive,
  limitFor,
  liftUntil,
  validLiftReason,
  type LimitError,
  type SocialAction,
} from '@learning-hub/core/moderation'
import { can as guildCan, type GroupRole } from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../client'
import { guildMembers, socialCounters, socialLimitLifts } from '../schema'
import { appendLog } from './moderation-log'

export type SocialLimitError = LimitError | { code: 'not_moderator' } | { code: 'not_found' }

function guildRoleOf(guildId: number, alias: string, db: LearningHubDB): GroupRole | null {
  return (
    (db
      .select({ role: guildMembers.role })
      .from(guildMembers)
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, alias)))
      .get()?.role as GroupRole | undefined) ?? null
  )
}

function windowOf(now: number): number {
  return now - (now % WINDOW_MS)
}

/** A live lift means the counters do not apply to that account right now. */
export function activeLift(target: string, now: number, database?: LearningHubDB): number | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(socialLimitLifts)
    .where(eq(socialLimitLifts.target, target))
    .orderBy(socialLimitLifts.until)
    .all()
    .filter((r) => liftActive(r.until, now))
    .pop()
  return row ? row.until : null
}

/**
 * Counts one social action and refuses past the limit with the window and the reset time. A live
 * lift skips the counter, and the refusal names the limit rather than leaving a person guessing.
 */
export function consumeAction(
  input: {
    actor: string
    action: SocialAction
    accountCreatedAt?: number | null
    now: number
  },
  database?: LearningHubDB,
): { ok: true; used: number; limit: number } | { ok: false; error: SocialLimitError } {
  const db = database ?? getDb()
  const now = input.now
  const lift = activeLift(input.actor, now, db)
  if (lift !== null) return { ok: true, used: 0, limit: Number.POSITIVE_INFINITY }
  const windowStart = windowOf(now)
  const row = db
    .select()
    .from(socialCounters)
    .where(
      and(
        eq(socialCounters.actor, input.actor),
        eq(socialCounters.action, input.action),
        eq(socialCounters.windowStart, windowStart),
      ),
    )
    .get()
  const used = row?.used ?? 0
  const age =
    input.accountCreatedAt === null || input.accountCreatedAt === undefined
      ? Number.MAX_SAFE_INTEGER
      : now - input.accountCreatedAt
  const checked = checkLimit({ action: input.action, used, accountAgeMs: age, windowStart })
  if (!checked.ok) return checked
  if (row) {
    db.update(socialCounters)
      .set({ used: used + 1 })
      .where(
        and(
          eq(socialCounters.actor, input.actor),
          eq(socialCounters.action, input.action),
          eq(socialCounters.windowStart, windowStart),
        ),
      )
      .run()
  } else {
    db.insert(socialCounters)
      .values({ actor: input.actor, action: input.action, windowStart, used: 1 })
      .run()
  }
  const limit = checkLimit({ action: input.action, used: 0, accountAgeMs: age, windowStart })
  return { ok: true, used: used + 1, limit: limit.ok ? used + 1 : used + 1 }
}

/**
 * What one account has used this hour, per action, with the limit that applies and the reset time.
 * The limit is stated here for the same reason the refusal states it: nobody is left guessing.
 */
export function countersFor(
  actor: string,
  accountCreatedAt: number | null,
  now: number,
  database?: LearningHubDB,
): {
  action: SocialAction
  used: number
  limit: number
  resetsAt: number
  liftedUntil: number | null
}[] {
  const db = database ?? getDb()
  const windowStart = windowOf(now)
  const rows = db
    .select()
    .from(socialCounters)
    .where(and(eq(socialCounters.actor, actor), eq(socialCounters.windowStart, windowStart)))
    .all()
  const age = accountCreatedAt === null ? Number.MAX_SAFE_INTEGER : now - accountCreatedAt
  const liftedUntil = activeLift(actor, now, db)
  return SOCIAL_ACTIONS.map((action) => ({
    action,
    used: rows.find((r) => r.action === action)?.used ?? 0,
    limit: limitFor(action, age),
    resetsAt: windowStart + WINDOW_MS,
    liftedUntil,
  }))
}

/** A moderator lifts the limits for one account for 24 hours, with a reason that is logged. */
export function liftLimit(
  input: {
    id: string
    guildId: number
    target: string
    reason: string
    grantedBy: string
    logId: string
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; until: number } | { ok: false; error: SocialLimitError } {
  const db = database ?? getDb()
  if (!guildCan(guildRoleOf(input.guildId, input.grantedBy, db), 'remove_message')) {
    return { ok: false, error: { code: 'not_moderator' } }
  }
  if (!validLiftReason(input.reason)) return { ok: false, error: { code: 'lift_reason_required' } }
  const until = liftUntil(now)
  db.insert(socialLimitLifts)
    .values({
      id: input.id,
      guildId: input.guildId,
      target: input.target,
      reason: input.reason.trim(),
      grantedBy: input.grantedBy,
      until,
      at: now,
    })
    .run()
  appendLog(
    {
      id: input.logId,
      guildId: input.guildId,
      actorId: input.grantedBy,
      actorRole:
        guildRoleOf(input.guildId, input.grantedBy, db) === 'leader'
          ? 'senior_moderator'
          : 'moderator',
      targetKind: 'member',
      targetId: input.target,
      kind: 'lift_limit',
      reason: input.reason.trim(),
      after: JSON.stringify({ until }),
    },
    now,
    db,
  )
  return { ok: true, until }
}
