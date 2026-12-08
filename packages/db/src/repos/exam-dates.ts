/**
 * Exam dates and academic year calendars (spec 24/06 ARE-080 to ARE-082).
 * The rules live in `@learning-hub/core/exam-dates`; this file stores them.
 *
 * Invariants kept here:
 * - a calendar's `version` always matches its newest snapshot, written in the
 *   same transaction as the row update (ARE-081 rule 4);
 * - a passed date archives, never deletes, so history keeps its exam rows
 *   (ARE-082 rule 4);
 * - a workspace-shared date is read-only for members: that check is the
 *   caller's (the handler knows who is asking); this file stores both kinds.
 */
import { and, asc, eq, isNotNull, isNull, lt, or } from 'drizzle-orm'
import {
  validateAcademicCalendar,
  validateExamDate,
  type AcademicCalendar,
  type AcademicCalendarDraft,
  type AcademicCalendarWithPeriods,
  type AcademicPeriod,
  type AcademicPeriodDraft,
  type ExamDate,
  type ExamDateDraft,
} from '@learning-hub/core/exam-dates'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import {
  academicCalendarVersions,
  academicCalendars,
  academicPeriods,
  courses,
  examDates,
} from '../schema'
import { pendingKeyChangeTombstone } from '../sync'
import { installScopeMatches } from './install-scope'

export interface ExamDateOptions {
  db?: LearningHubDB
  now?: Date
}

/** Workspace is required on routes so every date query binds row identity to its scope. */
export interface ExamDateWorkspaceOptions extends ExamDateOptions {
  workspaceId: string | null
}

const nowIso = (opts: ExamDateOptions) => (opts.now ?? new Date()).toISOString()

function workspacePredicate(workspaceId: string | null) {
  // The install's own scope answers to two spellings - `null` and the `'local'` sentinel - and rows
  // created before workspaces were introduced have no scope at all. All three are the install's, and
  // `installScopeMatches` is the one rule that says so (#8304).
  return installScopeMatches(examDates.workspaceId, workspaceId)
}

function toExamDate(row: typeof examDates.$inferSelect): ExamDate {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    time: row.time,
    zoneId: row.zoneId,
    profileId: row.profileId,
    workspaceId: row.workspaceId,
    notes: row.notes,
    weight: row.weight,
    archivedAt: row.archivedAt,
    createdAt: row.createdAt,
  }
}

function toCalendar(row: typeof academicCalendars.$inferSelect): AcademicCalendar {
  return {
    id: row.id,
    nameEn: row.nameEn,
    nameAr: row.nameAr,
    regionTag: row.regionTag,
    sourceNote: row.sourceNote,
    version: row.version,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

/** Reject a draft that breaks a rule, with every violation attached. */
function assertValid(violations: { path: string; code: string }[], what: string): void {
  if (violations.length > 0) {
    // The handler re-validates to return the per-field list; this is the backstop.
    throw new ValidationError(`Invalid ${what}: ${violations.map((v) => v.code).join(', ')}`)
  }
}

// ─── Exam dates (ARE-080) ───────────────────────────────────────────────────

/** Dates ascending by day, active first; archived only when asked (ARE-082 rule 1). */
export function listExamDates(
  opts: ExamDateWorkspaceOptions & { includeArchived?: boolean },
): ExamDate[] {
  const db = opts.db ?? getDb()
  const scope = workspacePredicate(opts.workspaceId)
  const where = opts.includeArchived ? scope : and(scope, isNull(examDates.archivedAt))
  const rows = db.select().from(examDates).where(where).orderBy(asc(examDates.date)).all()
  return rows.map(toExamDate)
}

/** A read of one date, by the seat asking as well as the workspace (#7089). */
export interface ExamDateReadOptions extends ExamDateWorkspaceOptions {
  /**
   * The actor asking. A date whose course is theirs is theirs to read even when the row carries no
   * workspace: a personal date is written with a null workspace, so a workspace predicate alone would
   * hide a member's own exam from them. The workspace half of the rule is unchanged.
   */
  actorId?: string
}

export function getExamDate(id: number, opts: ExamDateReadOptions): ExamDate | null {
  const db = opts.db ?? getDb()
  // The ownership that already exists decides it: the workspace the date was shared with, or the
  // course it belongs to. No new column, because exam_dates already carries both relationships.
  const row = db
    .select({ examDate: examDates })
    .from(examDates)
    .leftJoin(courses, eq(courses.id, examDates.courseId))
    .where(
      and(
        eq(examDates.id, id),
        or(
          workspacePredicate(opts.workspaceId),
          opts.actorId === undefined ? undefined : eq(courses.ownerActorId, opts.actorId),
        ),
      ),
    )
    .get()
  return row ? toExamDate(row.examDate) : null
}

export function createExamDate(draft: ExamDateDraft, opts: ExamDateWorkspaceOptions): ExamDate {
  assertValid(validateExamDate(draft), 'exam date')
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  const row = db
    .insert(examDates)
    .values({
      ...draft,
      workspaceId: opts.workspaceId,
      courseId: null,
      archivedAt: null,
      createdAt: at,
    })
    .returning()
    .get()
  return toExamDate(row)
}

/** Update one date; returns null when it does not exist. */
export function updateExamDate(
  id: number,
  draft: ExamDateDraft,
  opts: ExamDateWorkspaceOptions,
): ExamDate | null {
  assertValid(validateExamDate(draft), 'exam date')
  const db = opts.db ?? getDb()
  const commitKeyChange = pendingKeyChangeTombstone('exam_dates', id, db.$client)
  const changed = db
    .update(examDates)
    .set({ ...draft, workspaceId: opts.workspaceId })
    .where(and(eq(examDates.id, id), workspacePredicate(opts.workspaceId)))
    .returning()
    .all()
  if (changed.length > 0) commitKeyChange()
  return changed.length > 0 ? toExamDate(changed[0]!) : null
}

export function deleteExamDate(id: number, opts: ExamDateWorkspaceOptions): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .delete(examDates)
      .where(and(eq(examDates.id, id), workspacePredicate(opts.workspaceId)))
      .returning({ id: examDates.id })
      .all().length > 0
  )
}

/**
 * Move every active date whose day is before `beforeDateKey` to history
 * (ARE-082 rule 4). Returns the ids that moved. The caller passes today's day
 * key in the reader's zone so an all-day date never archives early.
 */
export function archivePassedExamDates(
  beforeDateKey: string,
  opts: ExamDateOptions = {},
): number[] {
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  return db
    .update(examDates)
    .set({ archivedAt: at })
    .where(and(isNull(examDates.archivedAt), lt(examDates.date, beforeDateKey)))
    .returning({ id: examDates.id })
    .all()
    .map((r) => r.id)
}

// ─── Academic calendars (ARE-081) ───────────────────────────────────────────

function periodsOf(db: LearningHubDB, calendarId: number): AcademicPeriod[] {
  return db
    .select()
    .from(academicPeriods)
    .where(eq(academicPeriods.calendarId, calendarId))
    .orderBy(asc(academicPeriods.position))
    .all()
}

export function listAcademicCalendars(opts: ExamDateOptions = {}): AcademicCalendarWithPeriods[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(academicCalendars)
    .orderBy(asc(academicCalendars.id))
    .all()
    .map((row) => ({ calendar: toCalendar(row), periods: periodsOf(db, row.id) }))
}

export function getAcademicCalendar(
  id: number,
  opts: ExamDateOptions = {},
): AcademicCalendarWithPeriods | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(academicCalendars).where(eq(academicCalendars.id, id)).get()
  if (!row) return null
  return { calendar: toCalendar(row), periods: periodsOf(db, id) }
}

/** Replace the period list; caller holds the transaction. */
function writePeriods(
  db: LearningHubDB,
  calendarId: number,
  drafts: readonly AcademicPeriodDraft[],
): void {
  db.delete(academicPeriods).where(eq(academicPeriods.calendarId, calendarId)).run()
  drafts.forEach((period, position) => {
    db.insert(academicPeriods)
      .values({ ...period, calendarId, position })
      .run()
  })
}

function snapshotVersion(
  db: LearningHubDB,
  calendarId: number,
  version: number,
  periods: readonly AcademicPeriodDraft[],
  at: string,
): void {
  db.insert(academicCalendarVersions)
    .values({ calendarId, version, periods: [...periods], createdAt: at })
    .run()
}

export function createAcademicCalendar(
  draft: AcademicCalendarDraft,
  opts: ExamDateOptions = {},
): AcademicCalendarWithPeriods {
  assertValid(validateAcademicCalendar(draft), 'academic calendar')
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  const { periods, ...fields } = draft
  const row = db
    .insert(academicCalendars)
    .values({ ...fields, version: 1, createdAt: at, updatedAt: at })
    .returning()
    .get()
  writePeriods(db, row.id, periods)
  snapshotVersion(db, row.id, 1, periods, at)
  return { calendar: toCalendar(row), periods: periodsOf(db, row.id) }
}

/** Update a calendar and bump its version with a new snapshot; null when missing. */
export function updateAcademicCalendar(
  id: number,
  draft: AcademicCalendarDraft,
  opts: ExamDateOptions = {},
): AcademicCalendarWithPeriods | null {
  assertValid(validateAcademicCalendar(draft), 'academic calendar')
  const db = opts.db ?? getDb()
  const existing = getAcademicCalendar(id, opts)
  if (!existing) return null
  const at = nowIso(opts)
  const version = existing.calendar.version + 1
  const { periods, ...fields } = draft
  const row = db
    .update(academicCalendars)
    .set({ ...fields, version, updatedAt: at })
    .where(eq(academicCalendars.id, id))
    .returning()
    .get()
  writePeriods(db, id, periods)
  snapshotVersion(db, id, version, periods, at)
  return { calendar: toCalendar(row), periods: periodsOf(db, id) }
}

export function deleteAcademicCalendar(id: number, opts: ExamDateOptions = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .delete(academicCalendars)
      .where(eq(academicCalendars.id, id))
      .returning({ id: academicCalendars.id })
      .all().length > 0
  )
}

/** The versions of one calendar, newest first. */
export function listAcademicCalendarVersions(
  calendarId: number,
  opts: ExamDateOptions = {},
): Array<{ version: number; periods: AcademicPeriodDraft[]; createdAt: string }> {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(academicCalendarVersions)
    .where(eq(academicCalendarVersions.calendarId, calendarId))
    .orderBy(asc(academicCalendarVersions.version))
    .all()
  return rows
    .map((r) => ({ version: r.version, periods: r.periods, createdAt: r.createdAt }))
    .reverse()
}

/**
 * The dates a workspace has shared with its members (ARE-080 rule 3).
 *
 * It returns every row that carries a `workspace_id` and it takes no caller: there is no workspace
 * argument, so there is nothing to compare a caller's own workspace against. Called as it stands, it
 * answers with every workspace's shared dates at once, which is why the test beside it pins that
 * shape rather than a route's use of it.
 *
 * Before it is wired it needs one of two things: a `workspaceId` argument filtered with
 * `eq(examDates.workspaceId, workspaceId)`, or a caller that already holds the rows to the caller's
 * own workspace and passes that scope in. Wired as it is, the first member-facing route to call it
 * hands one workspace another workspace's dates.
 *
 * NO CALL SITE YET. Nothing on main calls it. It ships as a tested reference for the member-facing
 * read ARE-080 rule 3 describes, rather than as a query wired to a route that has not been built.
 */
export function listSharedExamDates(opts: ExamDateOptions = {}): ExamDate[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(examDates)
    .where(isNotNull(examDates.workspaceId))
    .orderBy(asc(examDates.date))
    .all()
    .map(toExamDate)
}
