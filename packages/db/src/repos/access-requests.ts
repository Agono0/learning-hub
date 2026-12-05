/**
 * Access request rows (spec 04 PGS-323). The cooldown, expiry and first decision rules live in
 * `@learning-hub/core/pages/access-request`; this file stores and reads the rows.
 */
import { and, asc, desc, eq, isNull, lt } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { accessRequests } from '../schema'

export type AccessRequestState = 'open' | 'approved' | 'denied' | 'expired'

export interface AccessRequestRecord {
  id: string
  pageId: string
  userId: string
  level: 'full' | 'edit' | 'comment' | 'view'
  note: string
  state: AccessRequestState
  createdAt: number
  decidedBy: string | null
  decidedAt: number | null
}

const toRecord = (row: typeof accessRequests.$inferSelect): AccessRequestRecord => ({
  id: row.id,
  pageId: row.pageId,
  userId: row.userId,
  level: row.level,
  note: row.note,
  state: row.state,
  createdAt: row.createdAt,
  decidedBy: row.decidedBy,
  decidedAt: row.decidedAt,
})

export function createAccessRequest(
  input: {
    id: string
    pageId: string
    userId: string
    level: AccessRequestRecord['level']
    note: string
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): AccessRequestRecord {
  const db = opts.db ?? getDb()
  const [row] = db
    .insert(accessRequests)
    .values({
      id: input.id,
      pageId: input.pageId,
      userId: input.userId,
      level: input.level,
      note: input.note,
      state: 'open',
      createdAt: opts.now ?? Date.now(),
      decidedBy: null,
      decidedAt: null,
    })
    .returning()
    .all()
  if (!row) throw new Error('access request insert returned no row')
  return toRecord(row)
}

/** Requests for one page, newest first; `state` narrows to open ones for the dialog badge. */
export function listAccessRequests(
  input: { pageId?: string; userId?: string; state?: AccessRequestState },
  opts: { db?: LearningHubDB } = {},
): AccessRequestRecord[] {
  const db = opts.db ?? getDb()
  const where = [
    input.pageId ? eq(accessRequests.pageId, input.pageId) : undefined,
    input.userId ? eq(accessRequests.userId, input.userId) : undefined,
    input.state ? eq(accessRequests.state, input.state) : undefined,
  ].filter((clause): clause is NonNullable<typeof clause> => clause !== undefined)
  const query = db.select().from(accessRequests)
  const rows = (where.length > 0 ? query.where(and(...where)) : query)
    .orderBy(desc(accessRequests.createdAt))
    .all()
  return rows.map(toRecord)
}

/** The first decision wins: an already decided request is left alone. */
export function decideAccessRequest(
  input: { id: string; approverId: string; approve: boolean },
  opts: { db?: LearningHubDB; now?: number } = {},
): AccessRequestRecord | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .update(accessRequests)
    .set({
      state: input.approve ? 'approved' : 'denied',
      decidedBy: input.approverId,
      decidedAt: opts.now ?? Date.now(),
    })
    .where(and(eq(accessRequests.id, input.id), eq(accessRequests.state, 'open')))
    .returning()
    .all()
  return row ? toRecord(row) : null
}

/** Requests past their 14 days become expired; the returned ids are who to tell. */
export function expireAccessRequests(
  ttlMs: number,
  opts: { db?: LearningHubDB; now?: number } = {},
): string[] {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const stale = db
    .select({ id: accessRequests.id })
    .from(accessRequests)
    .where(and(eq(accessRequests.state, 'open'), lt(accessRequests.createdAt, now - ttlMs)))
    .orderBy(asc(accessRequests.createdAt))
    .all()
  if (stale.length === 0) return []
  db.update(accessRequests)
    .set({ state: 'expired' })
    .where(and(eq(accessRequests.state, 'open'), lt(accessRequests.createdAt, now - ttlMs)))
    .run()
  return stale.map((row) => row.id)
}

/** One open request per person per page, which the create route checks before inserting. */
export function findOpenAccessRequest(
  input: { pageId: string; userId: string },
  opts: { db?: LearningHubDB } = {},
): AccessRequestRecord | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(accessRequests)
    .where(
      and(
        eq(accessRequests.pageId, input.pageId),
        eq(accessRequests.userId, input.userId),
        eq(accessRequests.state, 'open'),
      ),
    )
    .all()[0]
  return row ? toRecord(row) : null
}

/** Undecided requests on a page, which is what the dialog lists. */
export function listOpenAccessRequests(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): AccessRequestRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(accessRequests)
    .where(and(eq(accessRequests.pageId, pageId), isNull(accessRequests.decidedAt)))
    .orderBy(desc(accessRequests.createdAt))
    .all()
    .map(toRecord)
}

/** One request by id, for the decision route that only holds its id. */
export function getAccessRequest(
  id: string,
  opts: { db?: LearningHubDB } = {},
): AccessRequestRecord | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(accessRequests).where(eq(accessRequests.id, id)).all()[0]
  return row ? toRecord(row) : null
}
