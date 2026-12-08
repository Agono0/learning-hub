/**
 * Question banks shared between courses (spec 20.21, LMS-210). The rules live in
 * `@learning-hub/core/courses`; this file reads and writes `question_banks`,
 * `question_bank_items`, `question_bank_versions` and `course_question_bank_pins` and applies them.
 *
 * Every write moves the bank's version forward by one and stores the whole bank as a snapshot at
 * that version, so a course that pinned an older version keeps reading exactly what it pinned. An
 * edit that would rewrite an awarded mark is refused before anything is written, and a removal is
 * refused while a pinned snapshot still holds the item.
 */
import { and, eq, inArray, isNull, sql } from 'drizzle-orm'
import {
  itemEditDecision,
  itemRemovalDecision,
  liveAttempts,
  nextItemKey,
  nextVersion,
  reachList,
  type BankItem,
  type CoursePin,
  type ItemEditDecision,
  type ReachLine,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { requireContentScope, type ContentScope } from './content-scope'
import { inCurriculumWorkspace } from './curriculum-scope'
import { withTransaction, type Transaction } from '../transaction'
import {
  courseExamAttempts,
  courseQuestionBankPins,
  courses,
  questionBankItems,
  questionBankVersions,
  questionBanks,
} from '../schema'

/** A transaction handle nests as a savepoint; the root handle opens a real transaction. */
type Db = LearningHubDB | Transaction

export interface BankSummary {
  id: number
  title: string
  description: string | null
  version: number
  itemCount: number
  /** Courses reading it, and the live attempts those courses have already graded from it. */
  pins: number
  liveAttempts: number
  updatedAt: number
}

export interface BankView extends BankSummary {
  ownerId: string
  items: (BankItem & { archived: boolean; version: number })[]
  versions: { version: number; note: string | null; createdBy: string; createdAt: number }[]
  reach: ReachLine[]
}

export type BankError =
  | { code: 'unknown_bank'; bankId: number }
  | { code: 'unknown_item'; key: string }
  | { code: 'unknown_course'; courseId: number }
  | { code: 'unknown_version'; version: number }
  | { code: 'empty_item' }
  /** An edit that would rewrite a mark already awarded (rule 3). */
  | {
      code: 'marks_awarded'
      courses: { courseId: string; courseTitle: string; attempts: number }[]
    }
  /** A removal while a pinned snapshot still holds the item (rule 5). */
  | { code: 'referenced'; courses: { courseId: string; courseTitle: string }[] }

function liveItems(db: Db, bankId: number): BankItem[] {
  return db
    .select({
      key: questionBankItems.key,
      exercise: questionBankItems.exercise,
      position: questionBankItems.position,
    })
    .from(questionBankItems)
    .where(and(eq(questionBankItems.bankId, bankId), isNull(questionBankItems.archivedAt)))
    .all()
    .sort((a, b) => a.position - b.position || a.key.localeCompare(b.key))
}

/** The bank and version one course reads, or null when it reads none. */
export function courseBankPin(
  scope: ContentScope,
  courseId: number,
  database?: LearningHubDB,
): { bankId: number; pinnedVersion: number } | null {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'courseBankPin')
  return (
    db
      .select({
        bankId: courseQuestionBankPins.bankId,
        pinnedVersion: courseQuestionBankPins.pinnedVersion,
      })
      .from(courseQuestionBankPins)
      .where(
        and(
          eq(courseQuestionBankPins.courseId, courseId),
          inCurriculumWorkspace(courseQuestionBankPins.workspaceId, workspaceId),
        ),
      )
      .get() ?? null
  )
}

/**
 * The items of one bank at one version, exactly as they were frozen. An attempt stores the bank and
 * version it was graded against, so a review reads the items the learner actually saw rather than
 * whatever the course pins today.
 */
export function examItemsAtVersion(
  scope: ContentScope,
  bankId: number,
  version: number,
  database?: LearningHubDB,
): BankItem[] | null {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'examItemsAtVersion')
  const row = db
    .select({ snapshot: questionBankVersions.snapshot })
    .from(questionBankVersions)
    .where(
      and(
        eq(questionBankVersions.bankId, bankId),
        eq(questionBankVersions.version, version),
        inCurriculumWorkspace(questionBankVersions.workspaceId, workspaceId),
      ),
    )
    .get()
  return row ? row.snapshot : null
}

/** The items a course's exam draws from, frozen at the version it pinned (rule 4). */
export function examItemsForCourse(
  scope: ContentScope,
  courseId: number,
  database?: LearningHubDB,
): { bankId: number; bankVersion: number; items: BankItem[] } | null {
  const db = database ?? getDb()
  const pin = courseBankPin(scope, courseId, db)
  if (!pin) return null
  const items = examItemsAtVersion(scope, pin.bankId, pin.pinnedVersion, db)
  if (!items) return null
  return { bankId: pin.bankId, bankVersion: pin.pinnedVersion, items }
}

/** Attempts already graded from this bank, per course: those marks are awarded and cannot move. */
function attemptsByCourse(db: Db, bankId: number): Map<number, number> {
  const rows = db
    .select({ courseId: courseExamAttempts.courseId, n: sql<number>`count(*)` })
    .from(courseExamAttempts)
    .where(and(eq(courseExamAttempts.bankId, bankId), isNull(courseExamAttempts.deletedAt)))
    .groupBy(courseExamAttempts.courseId)
    .all()
  return new Map(rows.map((r) => [r.courseId, Number(r.n)]))
}

/** Every course that reads this bank, as the core rules expect it. */
function pinsForBank(db: Db, bankId: number): CoursePin[] {
  const attempts = attemptsByCourse(db, bankId)
  return db
    .select({
      courseId: courseQuestionBankPins.courseId,
      title: courses.title,
      pinnedVersion: courseQuestionBankPins.pinnedVersion,
    })
    .from(courseQuestionBankPins)
    .innerJoin(courses, eq(courses.id, courseQuestionBankPins.courseId))
    .where(eq(courseQuestionBankPins.bankId, bankId))
    .all()
    .map((r) => ({
      courseId: String(r.courseId),
      courseTitle: r.title,
      pinnedVersion: r.pinnedVersion,
      attempts: attempts.get(r.courseId) ?? 0,
    }))
}

/**
 * The bank, only inside the workspace it belongs to (#7074).
 *
 * Every entry point below starts here, so a bank from another workspace answers "unknown bank"
 * rather than being read, and the rows that hang off it - items, versions, pins, attempts - are
 * reached only through a bank this read already established.
 */
function bankRow(db: Db, bankId: number, workspaceId: string | null) {
  return (
    db
      .select()
      .from(questionBanks)
      .where(
        and(
          eq(questionBanks.id, bankId),
          inCurriculumWorkspace(questionBanks.workspaceId, workspaceId),
        ),
      )
      .get() ?? null
  )
}

function itemRow(db: Db, bankId: number, key: string) {
  return (
    db
      .select()
      .from(questionBankItems)
      .where(and(eq(questionBankItems.bankId, bankId), eq(questionBankItems.key, key)))
      .get() ?? null
  )
}

/** The bank as one version froze it, for the removal guard. */
function snapshotAt(db: Db, bankId: number, version: number): BankItem[] {
  return (
    db
      .select({ snapshot: questionBankVersions.snapshot })
      .from(questionBankVersions)
      .where(
        and(eq(questionBankVersions.bankId, bankId), eq(questionBankVersions.version, version)),
      )
      .get()?.snapshot ?? []
  )
}

/** Writes the bank's current live items as the snapshot of `version` and moves the bank forward. */
function publish(
  tx: Transaction,
  bankId: number,
  version: number,
  by: string,
  now: number,
  note: string,
  workspaceId: string | null,
): void {
  tx.insert(questionBankVersions)
    .values({
      workspaceId,
      bankId,
      version,
      snapshot: liveItems(tx, bankId),
      note,
      createdBy: by,
      createdAt: now,
    })
    .run()
  tx.update(questionBanks)
    .set({ version, updatedAt: now })
    .where(eq(questionBanks.id, bankId))
    .run()
}

export function createBank(
  scope: ContentScope,
  input: { ownerId: string; title: string; description?: string | null },
  now: number = Date.now(),
  database?: LearningHubDB,
): { id: number; version: number } {
  const workspaceId = requireContentScope(scope, 'createBank')
  return withTransaction((tx) => {
    const row = tx
      .insert(questionBanks)
      .values({
        workspaceId,
        ownerId: input.ownerId,
        title: input.title,
        description: input.description ?? null,
        version: 1,
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: questionBanks.id })
      .all()[0]!
    tx.insert(questionBankVersions)
      .values({
        workspaceId,
        bankId: row.id,
        version: 1,
        snapshot: [],
        note: 'Bank created',
        createdBy: input.ownerId,
        createdAt: now,
      })
      .run()
    return { id: row.id, version: 1 }
  }, database)
}

export function listBanks(
  scope: ContentScope,
  ownerId: string,
  database?: LearningHubDB,
): BankSummary[] {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'listBanks')
  const rows = db
    .select()
    .from(questionBanks)
    .where(
      and(
        eq(questionBanks.ownerId, ownerId),
        inCurriculumWorkspace(questionBanks.workspaceId, workspaceId),
      ),
    )
    .all()
  if (rows.length === 0) return []
  const ids = rows.map((r) => r.id)
  const counts = new Map(
    db
      .select({ bankId: questionBankItems.bankId, n: sql<number>`count(*)` })
      .from(questionBankItems)
      .where(and(inArray(questionBankItems.bankId, ids), isNull(questionBankItems.archivedAt)))
      .groupBy(questionBankItems.bankId)
      .all()
      .map((r) => [r.bankId, Number(r.n)]),
  )
  return rows
    .map((r) => {
      const reach = reachList(pinsForBank(db, r.id), r.version)
      return {
        id: r.id,
        title: r.title,
        description: r.description,
        version: r.version,
        itemCount: counts.get(r.id) ?? 0,
        pins: reach.length,
        liveAttempts: liveAttempts(reach),
        updatedAt: r.updatedAt,
      }
    })
    .sort((a, b) => a.title.localeCompare(b.title))
}

export function getBank(
  scope: ContentScope,
  bankId: number,
  database?: LearningHubDB,
): BankView | null {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'getBank')
  const bank = bankRow(db, bankId, workspaceId)
  if (!bank) return null
  const reach = reachList(pinsForBank(db, bankId), bank.version)
  const items = db
    .select()
    .from(questionBankItems)
    .where(eq(questionBankItems.bankId, bankId))
    .all()
    .sort((a, b) => a.position - b.position || a.key.localeCompare(b.key))
    .map((r) => ({
      key: r.key,
      exercise: r.exercise,
      position: r.position,
      archived: r.archivedAt !== null,
      version: r.version,
    }))
  const versions = db
    .select({
      version: questionBankVersions.version,
      note: questionBankVersions.note,
      createdBy: questionBankVersions.createdBy,
      createdAt: questionBankVersions.createdAt,
    })
    .from(questionBankVersions)
    .where(eq(questionBankVersions.bankId, bankId))
    .all()
    .sort((a, b) => b.version - a.version)
  return {
    id: bank.id,
    ownerId: bank.ownerId,
    title: bank.title,
    description: bank.description,
    version: bank.version,
    itemCount: items.filter((i) => !i.archived).length,
    pins: reach.length,
    liveAttempts: liveAttempts(reach),
    updatedAt: bank.updatedAt,
    items,
    versions,
    reach,
  }
}

export function addBankItem(
  scope: ContentScope,
  bankId: number,
  exercise: Record<string, unknown>,
  by: string,
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true; key: string; version: number } | { ok: false; error: BankError } {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'addBankItem')
  const bank = bankRow(db, bankId, workspaceId)
  if (!bank) return { ok: false, error: { code: 'unknown_bank', bankId } }
  if (!exercise || typeof exercise !== 'object' || Object.keys(exercise).length === 0) {
    return { ok: false, error: { code: 'empty_item' } }
  }
  return withTransaction((tx) => {
    const keys = tx
      .select({ key: questionBankItems.key })
      .from(questionBankItems)
      .where(eq(questionBankItems.bankId, bankId))
      .all()
      .map((r) => r.key)
    const key = nextItemKey(keys)
    const version = nextVersion(bank.version)
    tx.insert(questionBankItems)
      .values({
        workspaceId,
        bankId,
        key,
        exercise,
        position: keys.length,
        version,
        createdAt: now,
        updatedAt: now,
      })
      .run()
    publish(tx, bankId, version, by, now, `Added ${key}`, workspaceId)
    return { ok: true as const, key, version }
  }, db)
}

/** What an edit would reach, and whether it may be saved. Reads only, writes nothing (rule 2). */
export function previewBankItemEdit(
  scope: ContentScope,
  bankId: number,
  key: string,
  next: Record<string, unknown>,
  database?: LearningHubDB,
): { ok: true; decision: ItemEditDecision } | { ok: false; error: BankError } {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'previewBankItemEdit')
  const bank = bankRow(db, bankId, workspaceId)
  if (!bank) return { ok: false, error: { code: 'unknown_bank', bankId } }
  const item = itemRow(db, bankId, key)
  if (!item) return { ok: false, error: { code: 'unknown_item', key } }
  return {
    ok: true,
    decision: itemEditDecision({
      before: item.exercise,
      after: next,
      pins: pinsForBank(db, bankId),
      bankVersion: bank.version,
    }),
  }
}

export function editBankItem(
  scope: ContentScope,
  bankId: number,
  key: string,
  next: Record<string, unknown>,
  by: string,
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true; version: number; decision: ItemEditDecision } | { ok: false; error: BankError } {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'editBankItem')
  const preview = previewBankItemEdit(scope, bankId, key, next, db)
  if (!preview.ok) return preview
  if (preview.decision.refusal) {
    return {
      ok: false,
      error: { code: 'marks_awarded', courses: preview.decision.refusal.courses },
    }
  }
  const bank = bankRow(db, bankId, workspaceId)!
  return withTransaction((tx) => {
    const version = nextVersion(bank.version)
    tx.update(questionBankItems)
      .set({ exercise: next, version, updatedAt: now })
      .where(and(eq(questionBankItems.bankId, bankId), eq(questionBankItems.key, key)))
      .run()
    publish(tx, bankId, version, by, now, `Edited ${key}`, workspaceId)
    return { ok: true as const, version, decision: preview.decision }
  }, db)
}

/** Archives an item. Refused while a pinned snapshot still holds it (rule 5). */
export function archiveBankItem(
  scope: ContentScope,
  bankId: number,
  key: string,
  by: string,
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true; version: number } | { ok: false; error: BankError } {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'archiveBankItem')
  const bank = bankRow(db, bankId, workspaceId)
  if (!bank) return { ok: false, error: { code: 'unknown_bank', bankId } }
  if (!itemRow(db, bankId, key)) return { ok: false, error: { code: 'unknown_item', key } }
  const pins = pinsForBank(db, bankId).map((p) => ({
    courseId: p.courseId,
    courseTitle: p.courseTitle,
    snapshot: snapshotAt(db, bankId, p.pinnedVersion),
  }))
  const decision = itemRemovalDecision(pins, key)
  if (decision.refusal) {
    return { ok: false, error: { code: 'referenced', courses: decision.refusal.courses } }
  }
  return withTransaction((tx) => {
    const version = nextVersion(bank.version)
    tx.update(questionBankItems)
      .set({ archivedAt: now, updatedAt: now })
      .where(and(eq(questionBankItems.bankId, bankId), eq(questionBankItems.key, key)))
      .run()
    publish(tx, bankId, version, by, now, `Removed ${key}`, workspaceId)
    return { ok: true as const, version }
  }, db)
}

/** Pins a course to one version of a bank. No version given pins the current one. */
export function pinCourseBank(
  scope: ContentScope,
  input: { courseId: number; bankId: number; version?: number; by: string },
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true; pinnedVersion: number } | { ok: false; error: BankError } {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'pinCourseBank')
  const bank = bankRow(db, input.bankId, workspaceId)
  if (!bank) return { ok: false, error: { code: 'unknown_bank', bankId: input.bankId } }
  const course = db
    .select({ id: courses.id })
    .from(courses)
    .where(
      and(
        eq(courses.id, input.courseId),
        inCurriculumWorkspace(courses.workspaceId, workspaceId),
      ),
    )
    .get()
  if (!course) return { ok: false, error: { code: 'unknown_course', courseId: input.courseId } }
  const version = input.version ?? bank.version
  const exists = db
    .select({ id: questionBankVersions.id })
    .from(questionBankVersions)
    .where(
      and(eq(questionBankVersions.bankId, input.bankId), eq(questionBankVersions.version, version)),
    )
    .get()
  if (!exists) return { ok: false, error: { code: 'unknown_version', version } }
  db.insert(courseQuestionBankPins)
    .values({
      workspaceId,
      courseId: input.courseId,
      bankId: input.bankId,
      pinnedVersion: version,
      pinnedAt: now,
      pinnedBy: input.by,
    })
    .onConflictDoUpdate({
      target: courseQuestionBankPins.courseId,
      set: { bankId: input.bankId, pinnedVersion: version, pinnedAt: now, pinnedBy: input.by },
    })
    .run()
  return { ok: true, pinnedVersion: version }
}

export function unpinCourseBank(
  scope: ContentScope,
  courseId: number,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'unpinCourseBank')
  return (
    db
      .delete(courseQuestionBankPins)
      .where(
        and(
          eq(courseQuestionBankPins.courseId, courseId),
          inCurriculumWorkspace(courseQuestionBankPins.workspaceId, workspaceId),
        ),
      )
      .run().changes > 0
  )
}
