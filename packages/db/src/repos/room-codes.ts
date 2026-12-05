/**
 * Room codes (spec SOC-803). The rules live in `@learning-hub/core/online`; this file issues a code
 * that avoids the confusable characters, retries a collision instead of overwriting, refuses a
 * code released less than 24 hours ago, joins a spoken code typed badly, and waits after five wrong
 * attempts in a minute. A wrong code never says whether a room once existed.
 */
import { and, eq, gte } from 'drizzle-orm'
import {
  ATTEMPT_WINDOW_MS,
  attemptRefusal,
  codeReusable,
  generateCode,
  isValidCode,
  normalizeCode,
} from '@learning-hub/core/online/room-code'
import { getDb, type LearningHubDB } from '../client'
import { roomCodeAttempts, roomCodes } from '../schema'

export type RoomCodeError =
  { code: 'not_found' } | { code: 'too_many_attempts'; waitMs: number } | { code: 'bad_code' }

function newAttemptId(): string {
  const b = new Uint8Array(6)
  globalThis.crypto.getRandomValues(b)
  return `rc_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

/** Issues a code for a room, retrying a collision and never reusing one released recently. */
export function issueCode(
  input: { guildId: number },
  now: number,
  database?: LearningHubDB,
): { ok: true; code: string } {
  const db = database ?? getDb()
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = generateCode()
    const existing = db.select().from(roomCodes).where(eq(roomCodes.code, code)).get()
    if (existing) {
      if (existing.guildId === input.guildId && existing.releasedAt === null) {
        return { ok: true, code }
      }
      if (!codeReusable(existing.releasedAt, now)) continue
      db.update(roomCodes)
        .set({ guildId: input.guildId, createdAt: now, releasedAt: null })
        .where(eq(roomCodes.code, code))
        .run()
      return { ok: true, code }
    }
    db.insert(roomCodes)
      .values({ code, guildId: input.guildId, createdAt: now, releasedAt: null })
      .run()
    return { ok: true, code }
  }
  const code = generateCode()
  db.insert(roomCodes)
    .values({ code, guildId: input.guildId, createdAt: now, releasedAt: null })
    .run()
  return { ok: true, code }
}

/** The code shown on the room screen. */
export function codeFor(guildId: number, database?: LearningHubDB): string | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(roomCodes)
    .where(eq(roomCodes.guildId, guildId))
    .all()
    .find((r) => r.releasedAt === null)
  return row?.code ?? null
}

/** Releasing a code when the room closes, so the 24 hour window starts. */
export function releaseCode(
  input: { guildId: number },
  now: number,
  database?: LearningHubDB,
): { ok: true; released: boolean } {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(roomCodes)
    .where(eq(roomCodes.guildId, input.guildId))
    .all()
    .find((r) => r.releasedAt === null)
  if (!row) return { ok: true, released: false }
  db.update(roomCodes).set({ releasedAt: now }).where(eq(roomCodes.code, row.code)).run()
  return { ok: true, released: true }
}

/** Attempts inside the window for one person. */
export function attemptsInWindow(actor: string, now: number, database?: LearningHubDB): number {
  const db = database ?? getDb()
  return db
    .select()
    .from(roomCodeAttempts)
    .where(
      and(eq(roomCodeAttempts.actor, actor), gte(roomCodeAttempts.at, now - ATTEMPT_WINDOW_MS)),
    )
    .all().length
}

/**
 * Joins by a spoken code: case, spaces and hyphens are noise. A wrong code records the attempt and
 * says only that the room was not found.
 */
export function joinByCode(
  input: { actor: string; code: string },
  now: number,
  database?: LearningHubDB,
): { ok: true; guildId: number } | { ok: false; error: RoomCodeError } {
  const db = database ?? getDb()
  const limited = attemptRefusal(attemptsInWindow(input.actor, now, db))
  if (!limited.ok) return { ok: false, error: limited.error }
  const code = normalizeCode(input.code)
  if (!isValidCode(code)) {
    db.insert(roomCodeAttempts).values({ id: newAttemptId(), actor: input.actor, at: now }).run()
    return { ok: false, error: { code: 'not_found' } }
  }
  const row = db.select().from(roomCodes).where(eq(roomCodes.code, code)).get()
  if (!row || row.releasedAt !== null) {
    db.insert(roomCodeAttempts).values({ id: newAttemptId(), actor: input.actor, at: now }).run()
    return { ok: false, error: { code: 'not_found' } }
  }
  return { ok: true, guildId: row.guildId }
}
