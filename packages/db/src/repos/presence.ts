/**
 * Presence in a room (spec SOC-801). The rules live in `@learning-hub/core/online`; this file keeps
 * one beat per person per room in `presence_beats`, deletes a beat the moment it goes stale, and
 * never keeps a history of when someone was online. A hidden person sees others without being
 * listed, and the list is capped with the rest as a count.
 */
import { and, eq, lt } from 'drizzle-orm'
import {
  PRESENCE_TTL_MS,
  visiblePresence,
  type PresenceEntry,
} from '@learning-hub/core/online/presence'
import { getDb, type LearningHubDB } from '../client'
import { presenceBeats } from '../schema'

export interface PresenceView {
  listed: { alias: string; hidden: boolean }[]
  rest: number
  count: number
}

/** A beat, and the stale ones swept in the same step so nothing lingers. */
export function beat(
  input: { guildId: number; alias: string },
  now: number,
  database?: LearningHubDB,
): void {
  const db = database ?? getDb()
  db.delete(presenceBeats)
    .where(lt(presenceBeats.lastSeenAt, now - PRESENCE_TTL_MS))
    .run()
  const existing = db
    .select()
    .from(presenceBeats)
    .where(and(eq(presenceBeats.guildId, input.guildId), eq(presenceBeats.alias, input.alias)))
    .get()
  if (existing) {
    db.update(presenceBeats)
      .set({ lastSeenAt: now })
      .where(and(eq(presenceBeats.guildId, input.guildId), eq(presenceBeats.alias, input.alias)))
      .run()
  } else {
    db.insert(presenceBeats)
      .values({ guildId: input.guildId, alias: input.alias, lastSeenAt: now, hidden: 0 })
      .run()
  }
}

/** Leaving removes the beat at once; presence is a connection, not a record. */
export function leave(input: { guildId: number; alias: string }, database?: LearningHubDB): void {
  const db = database ?? getDb()
  db.delete(presenceBeats)
    .where(and(eq(presenceBeats.guildId, input.guildId), eq(presenceBeats.alias, input.alias)))
    .run()
}

/** The hidden setting: a hidden person sees others while not being listed. */
export function setHidden(
  input: { guildId: number; alias: string; hidden: boolean },
  now: number,
  database?: LearningHubDB,
): { ok: true } {
  const db = database ?? getDb()
  const existing = db
    .select()
    .from(presenceBeats)
    .where(and(eq(presenceBeats.guildId, input.guildId), eq(presenceBeats.alias, input.alias)))
    .get()
  const hidden = input.hidden ? 1 : 0
  if (existing) {
    db.update(presenceBeats)
      .set({ hidden })
      .where(and(eq(presenceBeats.guildId, input.guildId), eq(presenceBeats.alias, input.alias)))
      .run()
  } else {
    db.insert(presenceBeats)
      .values({ guildId: input.guildId, alias: input.alias, lastSeenAt: now, hidden })
      .run()
  }
  return { ok: true }
}

/** What one viewer is shown in the room, capped with the rest as a count. */
export function presenceFor(
  input: { guildId: number; viewer: string },
  now: number,
  database?: LearningHubDB,
): PresenceView {
  const db = database ?? getDb()
  db.delete(presenceBeats)
    .where(lt(presenceBeats.lastSeenAt, now - PRESENCE_TTL_MS))
    .run()
  const rows = db.select().from(presenceBeats).where(eq(presenceBeats.guildId, input.guildId)).all()
  const entries: PresenceEntry[] = rows.map((r) => ({
    alias: r.alias,
    lastSeenAt: r.lastSeenAt,
    hidden: r.hidden === 1,
  }))
  const view = visiblePresence(entries, input.viewer, now)
  return {
    listed: view.listed.map((e) => ({ alias: e.alias, hidden: e.hidden ?? false })),
    rest: view.rest,
    count: view.count,
  }
}
