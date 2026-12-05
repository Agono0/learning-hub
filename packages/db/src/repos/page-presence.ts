/**
 * Learning HUB, page presence repository (migration 391, spec 09 COL-002; the social presence repo is `presence.ts`).
 *
 * Storage only: the state rules live in `@learning-hub/core/collab-presence`. Rows older than 60 s are
 * deleted whenever a page is read or beaten, so a crashed client cannot leave a ghost.
 */
import { and, eq, lt } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { presenceSessions, type PresenceSessionRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: number }

/** Same as EXPIRE_AFTER_MS in core; db does not import the rule, it only enforces the cut. */
export const PRESENCE_TTL_MS = 60_000

export interface HeartbeatInput {
  pageId: string
  userId: string
  deviceId: string
  tabId: string
  state: string
  cursor?: { blockId: string; anchor: number; head: number } | null
}

export function purgeExpired(opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  return db
    .delete(presenceSessions)
    .where(lt(presenceSessions.lastSeenAt, now - PRESENCE_TTL_MS + 1))
    .run().changes
}

/** Insert or refresh the tab's row. `joinedAt` is set once, on the first beat. */
export function upsertHeartbeat(input: HeartbeatInput, opts: Opts = {}): PresenceSessionRow {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const cursorJson = input.cursor ? JSON.stringify({ ...input.cursor, updatedAt: now }) : null
  purgeExpired({ db, now })
  return db
    .insert(presenceSessions)
    .values({
      pageId: input.pageId,
      userId: input.userId,
      deviceId: input.deviceId,
      tabId: input.tabId,
      state: input.state,
      cursorJson,
      lastSeenAt: now,
      joinedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        presenceSessions.pageId,
        presenceSessions.userId,
        presenceSessions.deviceId,
        presenceSessions.tabId,
      ],
      set: {
        state: input.state,
        lastSeenAt: now,
        ...(input.cursor !== undefined ? { cursorJson } : {}),
      },
    })
    .returning()
    .get()
}

export function listPageSessions(pageId: string, opts: Opts = {}): PresenceSessionRow[] {
  const db = opts.db ?? getDb()
  purgeExpired({ db, now: opts.now })
  return db.select().from(presenceSessions).where(eq(presenceSessions.pageId, pageId)).all()
}

/** Remove one tab, for a clean close. Returns whether a row existed. */
export function removeTab(
  input: { pageId: string; userId: string; deviceId: string; tabId: string },
  opts: Opts = {},
): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .delete(presenceSessions)
      .where(
        and(
          eq(presenceSessions.pageId, input.pageId),
          eq(presenceSessions.userId, input.userId),
          eq(presenceSessions.deviceId, input.deviceId),
          eq(presenceSessions.tabId, input.tabId),
        ),
      )
      .run().changes > 0
  )
}

/** Remove everything a person has on a page, when their access is revoked. */
export function removeUserFromPage(pageId: string, userId: string, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  return db
    .delete(presenceSessions)
    .where(and(eq(presenceSessions.pageId, pageId), eq(presenceSessions.userId, userId)))
    .run().changes
}
