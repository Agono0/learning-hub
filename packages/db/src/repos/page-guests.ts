/**
 * Guest invites and the pages they reach (spec 04 PGS-324). The level limits and the invite
 * expiry live in `@learning-hub/core/pages/guests`; this file stores them.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { guestPageAccess, pageGuests } from '../schema'

export type GuestLevelRow = 'view' | 'comment' | 'edit'

export interface PageGuestRecord {
  id: string
  workspaceId: string
  email: string
  level: GuestLevelRow
  language: 'en' | 'ar'
  invitedBy: string
  invitedAt: number
  expiresAt: number
  acceptedAt: number | null
  removedAt: number | null
  userId: string | null
}

const toRecord = (row: typeof pageGuests.$inferSelect): PageGuestRecord => ({
  id: row.id,
  workspaceId: row.workspaceId,
  email: row.email,
  level: row.level,
  language: row.language,
  invitedBy: row.invitedBy,
  invitedAt: row.invitedAt,
  expiresAt: row.expiresAt,
  acceptedAt: row.acceptedAt,
  removedAt: row.removedAt,
  userId: row.userId,
})

export function createPageGuest(
  input: {
    id: string
    workspaceId: string
    email: string
    level: GuestLevelRow
    language: 'en' | 'ar'
    invitedBy: string
    expiresAt: number
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): PageGuestRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const [row] = db
    .insert(pageGuests)
    .values({
      id: input.id,
      workspaceId: input.workspaceId,
      email: input.email.trim().toLowerCase(),
      level: input.level,
      language: input.language,
      invitedBy: input.invitedBy,
      invitedAt: now,
      expiresAt: input.expiresAt,
      acceptedAt: null,
      removedAt: null,
      userId: null,
    })
    .returning()
    .all()
  if (!row) throw new Error('guest insert returned no row')
  return toRecord(row)
}

/** Guests of a workspace, live ones only unless `includeRemoved`. */
export function listPageGuests(
  input: { workspaceId: string; includeRemoved?: boolean },
  opts: { db?: LearningHubDB } = {},
): PageGuestRecord[] {
  const db = opts.db ?? getDb()
  const where = input.includeRemoved
    ? eq(pageGuests.workspaceId, input.workspaceId)
    : and(eq(pageGuests.workspaceId, input.workspaceId), isNull(pageGuests.removedAt))
  return db
    .select()
    .from(pageGuests)
    .where(where)
    .orderBy(asc(pageGuests.invitedAt))
    .all()
    .map(toRecord)
}

/** A resend resets the expiry from the new send time. */
export function resendPageGuestInvite(
  input: { id: string; expiresAt: number },
  opts: { db?: LearningHubDB; now?: number } = {},
): PageGuestRecord | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .update(pageGuests)
    .set({ invitedAt: opts.now ?? Date.now(), expiresAt: input.expiresAt })
    .where(and(eq(pageGuests.id, input.id), isNull(pageGuests.removedAt)))
    .returning()
    .all()
  return row ? toRecord(row) : null
}

/** Removing a guest ends their page access in the same transaction as the mark. */
export function removePageGuest(
  id: string,
  opts: { db?: LearningHubDB; now?: number } = {},
): boolean {
  const db = opts.db ?? getDb()
  const result = db
    .update(pageGuests)
    .set({ removedAt: opts.now ?? Date.now() })
    .where(and(eq(pageGuests.id, id), isNull(pageGuests.removedAt)))
    .run()
  if (result.changes === 0) return false
  db.delete(guestPageAccess).where(eq(guestPageAccess.guestId, id)).run()
  return true
}

export function grantGuestPage(
  input: { guestId: string; pageId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(guestPageAccess)
    .values({ guestId: input.guestId, pageId: input.pageId, createdAt: opts.now ?? Date.now() })
    .onConflictDoNothing()
    .run()
}

export function listGuestPages(guestId: string, opts: { db?: LearningHubDB } = {}): string[] {
  const db = opts.db ?? getDb()
  return db
    .select({ pageId: guestPageAccess.pageId })
    .from(guestPageAccess)
    .where(eq(guestPageAccess.guestId, guestId))
    .all()
    .map((row) => row.pageId)
}

/** Converting a guest to a member keeps the page access and clears the invite. */
export function convertPageGuestToMember(
  input: { id: string; userId: string; level: GuestLevelRow },
  opts: { db?: LearningHubDB; now?: number } = {},
): PageGuestRecord | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .update(pageGuests)
    .set({ userId: input.userId, level: input.level, acceptedAt: opts.now ?? Date.now() })
    .where(eq(pageGuests.id, input.id))
    .returning()
    .all()
  return row ? toRecord(row) : null
}

/** The number of pages a guest reaches, for the badge. */
export function countGuestPages(guestId: string, opts: { db?: LearningHubDB } = {}): number {
  return listGuestPages(guestId, opts).length
}
