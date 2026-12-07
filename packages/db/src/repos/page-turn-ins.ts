/**
 * Turning in a shared page (spec 09 COL-1080 to COL-1085). The rules live in
 * `@learning-hub/core/assignments`; this file stores the frozen copy, the members it counts for,
 * and the withdraw and reopen history. A turn in is never overwritten: reopening keeps the row and
 * a fresh turn in is a new attempt.
 */
import { and, asc, desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { pageTurnIns } from '../schema'
import type { CreditShare, FrozenCopy } from '@learning-hub/core/assignments/index'

export interface TurnInRecord {
  id: string
  assignmentId: string
  pageId: string
  workspaceId: string
  submittedBy: string
  memberIds: string[]
  teacherIds: string[]
  frozen: FrozenCopy
  versionId: string
  state: 'turned_in' | 'withdrawn'
  attemptNo: number
  dueAt: number | null
  closesAt: number | null
  zone: string | null
  late: boolean
  credit: CreditShare[] | null
  submittedAt: number
  openedAt: number | null
  withdrawnAt: number | null
  reopenedAt: number | null
}

const toRecord = (row: typeof pageTurnIns.$inferSelect): TurnInRecord => ({
  id: row.id,
  assignmentId: row.assignmentId,
  pageId: row.pageId,
  workspaceId: row.workspaceId,
  submittedBy: row.submittedBy,
  memberIds: row.memberIds,
  teacherIds: row.teacherIds,
  frozen: row.frozen,
  versionId: row.versionId,
  state: row.state,
  attemptNo: row.attemptNo,
  dueAt: row.dueAt,
  closesAt: row.closesAt,
  zone: row.zone,
  late: row.late,
  credit: row.credit ?? null,
  submittedAt: row.submittedAt,
  openedAt: row.openedAt,
  withdrawnAt: row.withdrawnAt,
  reopenedAt: row.reopenedAt,
})

export function createTurnIn(
  input: {
    id: string
    assignmentId: string
    pageId: string
    workspaceId: string
    submittedBy: string
    memberIds: string[]
    teacherIds?: string[]
    frozen: FrozenCopy
    dueAt?: number | null
    closesAt?: number | null
    zone?: string | null
    late?: boolean
    attemptNo?: number
  },
  db: LearningHubDB = getDb(),
): TurnInRecord {
  db.insert(pageTurnIns)
    .values({
      id: input.id,
      assignmentId: input.assignmentId,
      pageId: input.pageId,
      workspaceId: input.workspaceId,
      submittedBy: input.submittedBy,
      memberIds: input.memberIds,
      teacherIds: input.teacherIds ?? [],
      frozen: input.frozen,
      versionId: input.frozen.versionId,
      state: 'turned_in',
      attemptNo: input.attemptNo ?? 1,
      dueAt: input.dueAt ?? null,
      closesAt: input.closesAt ?? null,
      zone: input.zone ?? null,
      late: input.late ?? false,
      submittedAt: input.frozen.frozenAtMs,
    })
    .run()
  return getScopedTurnIn(input, db) as TurnInRecord
}

/** Where a turn in lives: the assignment it was handed in to and the workspace it was handed in from. */
export interface TurnInScope {
  assignmentId: string
  workspaceId: string
}

/**
 * One turn in, read inside its assignment and workspace. A submission id from another assignment
 * or another workspace reads as missing, the same as an id that does not exist. Every write below
 * goes through this read, so the scope is part of the lookup and not a check placed before it.
 */
export function getScopedTurnIn(
  input: TurnInScope & { id: string },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  const row = db
    .select()
    .from(pageTurnIns)
    .where(
      and(
        eq(pageTurnIns.id, input.id),
        eq(pageTurnIns.assignmentId, input.assignmentId),
        eq(pageTurnIns.workspaceId, input.workspaceId),
      ),
    )
    .get()
  return row ? toRecord(row) : null
}

/**
 * The newest turn in for a page on an assignment in a workspace, withdrawn ones included. Newest
 * means the highest attempt number, then the latest time, so two rows that share a clock tick
 * still have one answer.
 */
export function latestTurnIn(
  input: TurnInScope & { pageId: string },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  const row = db
    .select()
    .from(pageTurnIns)
    .where(
      and(
        eq(pageTurnIns.assignmentId, input.assignmentId),
        eq(pageTurnIns.workspaceId, input.workspaceId),
        eq(pageTurnIns.pageId, input.pageId),
      ),
    )
    .orderBy(desc(pageTurnIns.attemptNo), desc(pageTurnIns.submittedAt))
    .get()
  return row ? toRecord(row) : null
}

export function listTurnIns(assignmentId: string, db: LearningHubDB = getDb()): TurnInRecord[] {
  return db
    .select()
    .from(pageTurnIns)
    .where(eq(pageTurnIns.assignmentId, assignmentId))
    .orderBy(asc(pageTurnIns.submittedAt))
    .all()
    .map(toRecord)
}

/**
 * One turn in, read inside its workspace for one of its members. A caller who holds no seat on the
 * work reads the same as an id that does not exist, so the answer never says whether the id is real.
 * There is no unscoped read of a turn in by id: every caller names where it is looking.
 */
export function getMemberTurnIn(
  input: { id: string; workspaceId: string; actorId: string },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  const row = db
    .select()
    .from(pageTurnIns)
    .where(and(eq(pageTurnIns.id, input.id), eq(pageTurnIns.workspaceId, input.workspaceId)))
    .get()
  if (!row || !row.memberIds.includes(input.actorId)) return null
  return toRecord(row)
}

/**
 * A member takes a turn in back. The row is read for that member inside its workspace and the
 * update repeats the scope in its `where`, so a caller who is not a member, or who names another
 * workspace, writes nothing and gets null.
 */
export function withdrawTurnIn(
  input: { id: string; workspaceId: string; actorId: string; nowMs: number },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  if (!getMemberTurnIn(input, db)) return null
  db.update(pageTurnIns)
    .set({ state: 'withdrawn', withdrawnAt: input.nowMs })
    .where(and(eq(pageTurnIns.id, input.id), eq(pageTurnIns.workspaceId, input.workspaceId)))
    .run()
  return getMemberTurnIn(input, db)
}

const inScope = (input: TurnInScope & { id: string }) =>
  and(
    eq(pageTurnIns.id, input.id),
    eq(pageTurnIns.assignmentId, input.assignmentId),
    eq(pageTurnIns.workspaceId, input.workspaceId),
  )

/** A teacher reopens: the earlier copy stays, and the next turn in is a new attempt. */
export function reopenTurnIn(
  input: TurnInScope & { id: string; nowMs: number },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  if (!getScopedTurnIn(input, db)) return null
  db.update(pageTurnIns).set({ reopenedAt: input.nowMs }).where(inScope(input)).run()
  return getScopedTurnIn(input, db)
}

export function markTurnInOpened(
  input: TurnInScope & { id: string; nowMs: number },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  const current = getScopedTurnIn(input, db)
  if (!current) return null
  if (current.openedAt === null)
    db.update(pageTurnIns).set({ openedAt: input.nowMs }).where(inScope(input)).run()
  return getScopedTurnIn(input, db)
}

/** A teacher's hand split of the credit, kept beside the turn in. */
export function setTurnInCredit(
  input: TurnInScope & { id: string; credit: CreditShare[] },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  if (!getScopedTurnIn(input, db)) return null
  db.update(pageTurnIns).set({ credit: input.credit }).where(inScope(input)).run()
  return getScopedTurnIn(input, db)
}
