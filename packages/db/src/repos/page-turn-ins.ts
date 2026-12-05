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
  return getTurnIn(input.id, db) as TurnInRecord
}

export function getTurnIn(id: string, db: LearningHubDB = getDb()): TurnInRecord | null {
  const row = db.select().from(pageTurnIns).where(eq(pageTurnIns.id, id)).get()
  return row ? toRecord(row) : null
}

/** The newest turn in for a page on an assignment, withdrawn ones included. */
export function latestTurnIn(
  input: { assignmentId: string; pageId: string },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  const row = db
    .select()
    .from(pageTurnIns)
    .where(
      and(eq(pageTurnIns.assignmentId, input.assignmentId), eq(pageTurnIns.pageId, input.pageId)),
    )
    .orderBy(desc(pageTurnIns.submittedAt))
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

export function withdrawTurnIn(
  input: { id: string; nowMs: number },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  db.update(pageTurnIns)
    .set({ state: 'withdrawn', withdrawnAt: input.nowMs })
    .where(eq(pageTurnIns.id, input.id))
    .run()
  return getTurnIn(input.id, db)
}

/** A teacher reopens: the earlier copy stays, and the next turn in is a new attempt. */
export function reopenTurnIn(
  input: { id: string; nowMs: number },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  db.update(pageTurnIns).set({ reopenedAt: input.nowMs }).where(eq(pageTurnIns.id, input.id)).run()
  return getTurnIn(input.id, db)
}

export function markTurnInOpened(
  input: { id: string; nowMs: number },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  const current = getTurnIn(input.id, db)
  if (!current) return null
  if (current.openedAt === null)
    db.update(pageTurnIns).set({ openedAt: input.nowMs }).where(eq(pageTurnIns.id, input.id)).run()
  return getTurnIn(input.id, db)
}

/** A teacher's hand split of the credit, kept beside the turn in. */
export function setTurnInCredit(
  input: { id: string; credit: CreditShare[] },
  db: LearningHubDB = getDb(),
): TurnInRecord | null {
  db.update(pageTurnIns).set({ credit: input.credit }).where(eq(pageTurnIns.id, input.id)).run()
  return getTurnIn(input.id, db)
}
