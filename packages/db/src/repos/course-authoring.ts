/**
 * Course authoring storage: the changelog, the release note, the feedback inbox and the report on a
 * wrong marked answer (spec 20.22 LMS-216..220, 20.26 LMS-241..245).
 *
 * Every rule lives in `@learning-hub/core/courses` — `changelog.ts` decides what a line says,
 * `release-note.ts` decides what an edit may do, `feedback.ts` decides what the author sees and what
 * withdrawing means, `item-report.ts` decides what a report changes (nothing, by itself). This file
 * reads the workspace's rows, hands them to those rules and writes back what the rules returned, so
 * a second implementation of any of those rules cannot appear here.
 */
import { and, desc, eq, inArray, isNull } from 'drizzle-orm'
import type { Change, Locale } from '@learning-hub/core/courses/changelog'
import {
  createFeedbackNote as coreCreateFeedbackNote,
  closeIssue as coreCloseIssue,
  markRead as coreMarkRead,
  mergeNotes as coreMergeNotes,
  reply as coreReply,
  withdrawNote as coreWithdrawNote,
  type Issue,
  type Note,
  type NoteKind,
  type NoteState,
  type Reply,
} from '@learning-hub/core/courses/feedback'
import { editNote as coreEditNote, type ReleaseNote } from '@learning-hub/core/courses/release-note'
import {
  accept as coreAccept,
  report as coreReport,
  type Correction,
  type ItemReport,
  type ReportState,
} from '@learning-hub/core/courses/item-report'
import { getDb, type LearningHubDB } from '../client'
import { assertScopeHeld, scopeHeld } from './scope-guard'
import {
  courseChangelogEntries,
  courseFeedbackIssues,
  courseFeedbackNotes,
  courseFeedbackReplies,
  courseReleaseNotes,
  courseTeachers,
  courses,
  itemCorrections,
  itemReports,
  questionBankItems,
  questionBanks,
} from '../schema'
import { withTransaction } from '../transaction'

/* ------------------------------------------------------------------ changelog (LMS-241..244) */

const toChange = (row: typeof courseChangelogEntries.$inferSelect): Change => ({
  kind: row.kind as Change['kind'],
  entity: row.entity as Change['entity'],
  key: row.key,
  label: row.label,
  ...(row.field === null ? {} : { field: row.field }),
  ...(row.before === null ? {} : { before: row.before }),
  ...(row.after === null ? {} : { after: row.after }),
  ...(row.detailFrom === null || row.detailTo === null
    ? {}
    : { detail: { from: row.detailFrom, to: row.detailTo } }),
})

/** Every stored change of one course edition, oldest first: the order the document reads in. */
export function listCourseChangelog(
  workspaceId: string,
  courseId: string,
  edition: string,
  db: LearningHubDB = getDb(),
): Change[] {
  return db
    .select()
    .from(courseChangelogEntries)
    .where(
      and(
        eq(courseChangelogEntries.workspaceId, workspaceId),
        eq(courseChangelogEntries.courseId, courseId),
        eq(courseChangelogEntries.edition, edition),
      ),
    )
    .orderBy(courseChangelogEntries.at, courseChangelogEntries.id)
    .all()
    .map(toChange)
}

/** Store one change; the line a reader sees is built from it by `describeChange`. */
export function addCourseChangelogEntry(
  input: {
    workspaceId: string
    courseId: string
    edition: string
    id: string
    at: string
    change: Change
  },
  db: LearningHubDB = getDb(),
): Change {
  db.insert(courseChangelogEntries)
    .values({
      id: input.id,
      workspaceId: input.workspaceId,
      courseId: input.courseId,
      edition: input.edition,
      entity: input.change.entity,
      kind: input.change.kind,
      key: input.change.key,
      label: input.change.label,
      field: input.change.field ?? null,
      before: input.change.before ?? null,
      after: input.change.after ?? null,
      detailFrom: input.change.detail?.from ?? null,
      detailTo: input.change.detail?.to ?? null,
      at: input.at,
    })
    .run()
  return input.change
}

/* ------------------------------------------------------------------ release note (LMS-245) */

const toReleaseNote = (row: typeof courseReleaseNotes.$inferSelect): ReleaseNote => ({
  courseId: row.courseId,
  edition: row.edition,
  body: row.body,
  locale: row.locale as Locale,
  at: row.at,
  history: row.history,
})

/** The note on one course edition, or null when the author has not written one. */
export function getCourseReleaseNote(
  workspaceId: string,
  courseId: string,
  edition: string,
  db: LearningHubDB = getDb(),
): ReleaseNote | null {
  const [row] = db
    .select()
    .from(courseReleaseNotes)
    .where(
      and(
        eq(courseReleaseNotes.workspaceId, workspaceId),
        eq(courseReleaseNotes.courseId, courseId),
        eq(courseReleaseNotes.edition, edition),
      ),
    )
    .all()
  return row ? toReleaseNote(row) : null
}

function writeReleaseNote(workspaceId: string, id: string, note: ReleaseNote, db: LearningHubDB) {
  // `id` is the note's public handle. It is set on the first write and left out of the conflict
  // update, so an edit keeps the id a client already holds.
  const edit = {
    workspaceId,
    courseId: note.courseId,
    edition: note.edition,
    body: note.body,
    locale: note.locale,
    at: note.at,
    history: note.history,
    updatedAt: new Date().toISOString(),
  }
  db.insert(courseReleaseNotes)
    .values({ id, ...edit })
    .onConflictDoUpdate({
      target: [
        courseReleaseNotes.workspaceId,
        courseReleaseNotes.courseId,
        courseReleaseNotes.edition,
      ],
      // The id is left out of the update: it is the note's public id and stays what the first write
      // gave it (#3839). An edit used to overwrite it with a recomputed one.
      set: { ...edit, id: undefined },
    })
    .run()
}

/** Write the first note on an edition. An existing note is an edit, not a second note. */
export function saveCourseReleaseNote(
  input: { workspaceId: string; id: string; note: ReleaseNote },
  db: LearningHubDB = getDb(),
): ReleaseNote {
  writeReleaseNote(input.workspaceId, input.id, input.note, db)
  return input.note
}

/**
 * Edit inside the ten minute window. `editNote` decides whether the edit is allowed and pushes the
 * replaced text into history; this function only stores what it returned, so an expired window
 * cannot be bypassed by a caller that forgot to check.
 */
export function editCourseReleaseNote(
  input: { workspaceId: string; courseId: string; edition: string; body: string; at: number },
  db: LearningHubDB = getDb(),
):
  | { ok: true; note: ReleaseNote }
  | { ok: false; refused: 'too-long' | 'empty' | 'promises' | 'window-closed' | 'missing' } {
  const existing = getCourseReleaseNote(input.workspaceId, input.courseId, input.edition, db)
  if (!existing) return { ok: false, refused: 'missing' }
  const edited = coreEditNote(existing, input.body, input.at)
  if (!edited.ok) return edited
  writeReleaseNote(input.workspaceId, `note:${input.courseId}:${input.edition}`, edited.note, db)
  return edited
}

/* ------------------------------------------------------------------ feedback (LMS-216..220) */

const toNote = (row: typeof courseFeedbackNotes.$inferSelect): Note => ({
  id: row.id,
  unitId: row.unitId,
  edition: row.edition,
  learnerId: row.learnerId,
  kind: row.kind as NoteKind,
  body: row.body,
  state: row.state as NoteState,
  at: row.at,
  shareName: row.shareName,
  ...(row.readAt === null ? {} : { readAt: row.readAt }),
})

/** Notes of one course, newest first; the inbox rule groups them by unit. */
export function listCourseFeedback(
  workspaceId: string,
  filter: { courseId?: string; learnerId?: string } = {},
  db: LearningHubDB = getDb(),
): Note[] {
  const where = [eq(courseFeedbackNotes.workspaceId, workspaceId)]
  if (filter.courseId) where.push(eq(courseFeedbackNotes.courseId, filter.courseId))
  if (filter.learnerId) where.push(eq(courseFeedbackNotes.learnerId, filter.learnerId))
  return db
    .select()
    .from(courseFeedbackNotes)
    .where(and(...where))
    .orderBy(desc(courseFeedbackNotes.at))
    .all()
    .map(toNote)
}

export function getCourseFeedbackNote(
  workspaceId: string,
  id: string,
  db: LearningHubDB = getDb(),
): Note | null {
  const [row] = db
    .select()
    .from(courseFeedbackNotes)
    .where(and(eq(courseFeedbackNotes.workspaceId, workspaceId), eq(courseFeedbackNotes.id, id)))
    .all()
  return row ? toNote(row) : null
}

/**
 * The course a stored note belongs to. A withdraw or a read names a course in its request, but the
 * note already has one: writing the request's value back would move a note to another course's
 * inbox on one wrong id, so the stored course wins.
 */
function storedCourseId(
  workspaceId: string,
  id: string,
  fallback: string,
  db: LearningHubDB,
): string {
  const [row] = db
    .select({ courseId: courseFeedbackNotes.courseId })
    .from(courseFeedbackNotes)
    .where(and(eq(courseFeedbackNotes.workspaceId, workspaceId), eq(courseFeedbackNotes.id, id)))
    .all()
  return row?.courseId ?? fallback
}

function writeNote(workspaceId: string, courseId: string, note: Note, db: LearningHubDB): void {
  const values = {
    id: note.id,
    workspaceId,
    courseId,
    unitId: note.unitId,
    edition: note.edition,
    learnerId: note.learnerId,
    kind: note.kind,
    body: note.body,
    state: note.state,
    at: note.at,
    shareName: note.shareName ?? false,
    readAt: note.readAt ?? null,
  }
  // The key pins the workspace, but the set still carries the course: a note id from another
  // course would be re-pointed at this one.
  assertScopeHeld(db, {
    table: courseFeedbackNotes,
    tableName: 'course_feedback_notes',
    key: and(
      eq(courseFeedbackNotes.workspaceId, values.workspaceId),
      eq(courseFeedbackNotes.id, values.id),
    ),
    column: courseFeedbackNotes.courseId,
    expected: values.courseId,
  })
  db.insert(courseFeedbackNotes)
    .values(values)
    .onConflictDoUpdate({
      target: [courseFeedbackNotes.workspaceId, courseFeedbackNotes.id],
      set: values,
      setWhere: scopeHeld(courseFeedbackNotes.courseId, values.courseId),
    })
    .run()
}

/** A learner's note, created by the rule so its first state is the rule's and not a literal here. */
export function addCourseFeedbackNote(
  input: {
    workspaceId: string
    courseId: string
    id: string
    unitId: string
    edition: string
    learnerId: string
    kind: NoteKind
    body: string
    at: number
    shareName?: boolean
  },
  db: LearningHubDB = getDb(),
): Note {
  const note = coreCreateFeedbackNote({
    id: input.id,
    unitId: input.unitId,
    edition: input.edition,
    learnerId: input.learnerId,
    kind: input.kind,
    body: input.body,
    at: input.at,
    shareName: input.shareName,
  })
  writeNote(input.workspaceId, input.courseId, note, db)
  return note
}

/** Withdraw a note until the author reads it; an already-read note is refused, not rewritten. */
export function withdrawCourseFeedbackNote(
  input: { workspaceId: string; courseId: string; id: string },
  db: LearningHubDB = getDb(),
): { ok: true; note: Note } | { ok: false; refused: 'already-read' | 'missing' } {
  const note = getCourseFeedbackNote(input.workspaceId, input.id, db)
  if (!note) return { ok: false, refused: 'missing' }
  const result = coreWithdrawNote(note)
  if (!result.ok) return result
  writeNote(
    input.workspaceId,
    storedCourseId(input.workspaceId, input.id, input.courseId, db),
    result.note,
    db,
  )
  return result
}

/** Mark one note read. The time comes from the caller so the rule stays pure. */
export function markCourseFeedbackRead(
  input: { workspaceId: string; courseId: string; id: string; at: number },
  db: LearningHubDB = getDb(),
): Note | null {
  const note = getCourseFeedbackNote(input.workspaceId, input.id, db)
  if (!note) return null
  const next = coreMarkRead(note, input.at)
  writeNote(
    input.workspaceId,
    storedCourseId(input.workspaceId, input.id, input.courseId, db),
    next,
    db,
  )
  return next
}

const toReply = (row: typeof courseFeedbackReplies.$inferSelect): Reply => ({
  noteId: row.noteId,
  authorId: row.authorId,
  body: row.body,
  at: row.at,
})

/** The one reply to a note, if the author has written it. */
export function getCourseFeedbackReply(
  workspaceId: string,
  noteId: string,
  db: LearningHubDB = getDb(),
): Reply | null {
  const [row] = db
    .select()
    .from(courseFeedbackReplies)
    .where(
      and(
        eq(courseFeedbackReplies.workspaceId, workspaceId),
        eq(courseFeedbackReplies.noteId, noteId),
      ),
    )
    .all()
  return row ? toReply(row) : null
}

/**
 * Reply once to the learner who wrote the note. `reply` refuses an empty or too-long body, and the
 * unique index makes a second reply a conflict rather than a second message to the same learner.
 */
export function replyToCourseFeedback(
  input: {
    workspaceId: string
    id: string
    noteId: string
    authorId: string
    body: string
    at: number
  },
  db: LearningHubDB = getDb(),
): Reply | null {
  const note = getCourseFeedbackNote(input.workspaceId, input.noteId, db)
  if (!note) return null
  // One reply per note: a second one would be a second message to the same learner, so it is
  // refused rather than written over the first.
  if (getCourseFeedbackReply(input.workspaceId, input.noteId, db)) return null
  const reply = coreReply({ note, authorId: input.authorId, body: input.body, at: input.at })
  if (!reply) return null
  db.insert(courseFeedbackReplies)
    .values({
      id: input.id,
      workspaceId: input.workspaceId,
      noteId: reply.noteId,
      authorId: reply.authorId,
      body: reply.body,
      at: reply.at,
    })
    .run()
  return reply
}

const toIssue = (row: typeof courseFeedbackIssues.$inferSelect): Issue => ({
  id: row.id,
  unitId: row.unitId,
  kind: row.kind as NoteKind,
  edition: row.edition,
  noteIds: row.noteIds,
  state: row.state as Issue['state'],
  ...(row.reason === null ? {} : { reason: row.reason }),
})

export function listCourseFeedbackIssues(
  workspaceId: string,
  courseId: string,
  db: LearningHubDB = getDb(),
): Issue[] {
  return db
    .select()
    .from(courseFeedbackIssues)
    .where(
      and(
        eq(courseFeedbackIssues.workspaceId, workspaceId),
        eq(courseFeedbackIssues.courseId, courseId),
      ),
    )
    .orderBy(desc(courseFeedbackIssues.at))
    .all()
    .map(toIssue)
}

function writeIssue(
  workspaceId: string,
  courseId: string,
  issue: Issue,
  at: number,
  db: LearningHubDB,
): Issue {
  const values = {
    id: issue.id,
    workspaceId,
    courseId,
    unitId: issue.unitId,
    kind: issue.kind,
    edition: issue.edition,
    noteIds: issue.noteIds,
    state: issue.state,
    reason: issue.reason ?? null,
    at,
  }
  assertScopeHeld(db, {
    table: courseFeedbackIssues,
    tableName: 'course_feedback_issues',
    key: and(
      eq(courseFeedbackIssues.workspaceId, values.workspaceId),
      eq(courseFeedbackIssues.id, values.id),
    ),
    column: courseFeedbackIssues.courseId,
    expected: values.courseId,
  })
  db.insert(courseFeedbackIssues)
    .values(values)
    .onConflictDoUpdate({
      target: [courseFeedbackIssues.workspaceId, courseFeedbackIssues.id],
      set: values,
      setWhere: scopeHeld(courseFeedbackIssues.courseId, values.courseId),
    })
    .run()
  return issue
}

/**
 * Merge notes into one issue. The issue keeps every note id it is given and never drops one; the
 * merge rule is `mergeNotes`, so a second merge of the same note is still one entry.
 */
export function mergeCourseFeedbackIssue(
  input: {
    workspaceId: string
    courseId: string
    issue: Issue
    noteIds: string[]
    at: number
  },
  db: LearningHubDB = getDb(),
): Issue {
  return writeIssue(
    input.workspaceId,
    input.courseId,
    coreMergeNotes(input.issue, input.noteIds),
    input.at,
    db,
  )
}

/** Close an issue with a reason. Closing keeps its notes and reports how many it kept. */
export function closeCourseFeedbackIssue(
  input: { workspaceId: string; courseId: string; issue: Issue; reason: string; at: number },
  db: LearningHubDB = getDb(),
): { issue: Issue; kept: number } {
  const notes = listCourseFeedback(input.workspaceId, { courseId: input.courseId }, db).filter(
    (note) => input.issue.noteIds.includes(note.id),
  )
  const closed = coreCloseIssue(input.issue, input.reason, notes)
  writeIssue(input.workspaceId, input.courseId, closed.issue, input.at, db)
  return closed
}

/* ------------------------------------------------------- wrong marked answer (LMS-219) */

const toItemReport = (row: typeof itemReports.$inferSelect): ItemReport => ({
  id: row.id,
  itemId: row.itemId,
  bankVersion: row.bankVersion,
  learnerId: row.learnerId,
  answer: row.answer,
  state: row.state as ReportState,
  at: row.at,
})

/** Send a report. It moves no mark: `marksAfterReport` says so and nothing here writes a grade. */
export function addItemReport(
  input: {
    workspaceId: string
    id: string
    itemId: string
    bankVersion: number
    learnerId: string
    answer: string
    at: number
    bankOwnerId: string | null
  },
  db: LearningHubDB = getDb(),
): ItemReport {
  const report = coreReport({
    id: input.id,
    itemId: input.itemId,
    bankVersion: input.bankVersion,
    learnerId: input.learnerId,
    answer: input.answer,
    at: input.at,
  })
  db.insert(itemReports)
    .values({
      id: report.id,
      workspaceId: input.workspaceId,
      itemId: report.itemId,
      bankVersion: report.bankVersion,
      learnerId: report.learnerId,
      answer: report.answer,
      state: report.state,
      at: report.at,
      bankOwnerId: input.bankOwnerId,
      outcomeSeenAt: null,
    })
    .run()
  return report
}

export function listItemReports(
  workspaceId: string,
  filter: { state?: ReportState; learnerId?: string; bankOwnerId?: string } = {},
  db: LearningHubDB = getDb(),
): ItemReport[] {
  const where = [eq(itemReports.workspaceId, workspaceId)]
  if (filter.state) where.push(eq(itemReports.state, filter.state))
  if (filter.learnerId) where.push(eq(itemReports.learnerId, filter.learnerId))
  if (filter.bankOwnerId) where.push(eq(itemReports.bankOwnerId, filter.bankOwnerId))
  return db
    .select()
    .from(itemReports)
    .where(and(...where))
    .orderBy(desc(itemReports.at))
    .all()
    .map(toItemReport)
}

export function getItemReport(
  workspaceId: string,
  id: string,
  db: LearningHubDB = getDb(),
): ItemReport | null {
  const [row] = db
    .select()
    .from(itemReports)
    .where(and(eq(itemReports.workspaceId, workspaceId), eq(itemReports.id, id)))
    .all()
  return row ? toItemReport(row) : null
}

const toCorrection = (row: typeof itemCorrections.$inferSelect): Correction => ({
  itemId: row.itemId,
  correct: row.correct,
  at: row.at,
  fromReportId: row.fromReportId,
})

/**
 * Accept a report: one transaction writes the report's new state and its correction, so a
 * correction can never exist without the report that justified it. `releasedRemarks` is the number
 * of released marks the caller is allowed to re-mark; the rule clamps it and this file only records
 * what the rule returned.
 */
export function acceptItemReport(
  input: {
    workspaceId: string
    id: string
    correct: string
    at: number
    releasedRemarks: number
    correctionId: string
  },
  db: LearningHubDB = getDb(),
): { report: ItemReport; correction: Correction; remarks: number } | null {
  const report = getItemReport(input.workspaceId, input.id, db)
  if (!report) return null
  const accepted = coreAccept({
    report,
    correct: input.correct,
    at: input.at,
    releasedRemarks: input.releasedRemarks,
  })
  withTransaction((tx) => {
    tx.update(itemReports)
      .set({ state: accepted.report.state })
      .where(and(eq(itemReports.workspaceId, input.workspaceId), eq(itemReports.id, input.id)))
      .run()
    tx.insert(itemCorrections)
      .values({
        id: input.correctionId,
        workspaceId: input.workspaceId,
        itemId: accepted.correction.itemId,
        correct: accepted.correction.correct,
        at: accepted.correction.at,
        fromReportId: accepted.correction.fromReportId,
      })
      .onConflictDoNothing()
      .run()
  }, db)
  return accepted
}

/** Decline a report. The learner still hears the outcome once, which the route records. */
export function declineItemReport(
  input: { workspaceId: string; id: string },
  db: LearningHubDB = getDb(),
): ItemReport | null {
  const report = getItemReport(input.workspaceId, input.id, db)
  if (!report) return null
  db.update(itemReports)
    .set({ state: 'declined' })
    .where(and(eq(itemReports.workspaceId, input.workspaceId), eq(itemReports.id, input.id)))
    .run()
  return { ...report, state: 'declined' }
}

/** Mark the outcome as told, so the learner hears it once and not on every open. */
export function markItemReportOutcomeSeen(
  input: { workspaceId: string; id: string; at: number },
  db: LearningHubDB = getDb(),
): boolean {
  const report = getItemReport(input.workspaceId, input.id, db)
  if (!report) return false
  db.update(itemReports)
    .set({ outcomeSeenAt: input.at })
    .where(and(eq(itemReports.workspaceId, input.workspaceId), eq(itemReports.id, input.id)))
    .run()
  return true
}

/** The correction an accepted report left on an item, if any: what a new attempt reads. */
export function getItemCorrection(
  workspaceId: string,
  itemId: string,
  db: LearningHubDB = getDb(),
): Correction | null {
  const [row] = db
    .select()
    .from(itemCorrections)
    .where(and(eq(itemCorrections.workspaceId, workspaceId), eq(itemCorrections.itemId, itemId)))
    .orderBy(desc(itemCorrections.at))
    .all()
  return row ? toCorrection(row) : null
}

/** Reports whose outcome the learner has not been told yet. */
export function pendingOutcomeReports(
  workspaceId: string,
  learnerId: string,
  db: LearningHubDB = getDb(),
): ItemReport[] {
  const rows = db
    .select()
    .from(itemReports)
    .where(
      and(
        eq(itemReports.workspaceId, workspaceId),
        eq(itemReports.learnerId, learnerId),
        inArray(itemReports.state, ['accepted', 'declined']),
      ),
    )
    .orderBy(desc(itemReports.at))
    .all()
  return rows.filter((row) => row.outcomeSeenAt === null).map(toItemReport)
}

/* ------------------------------------------------------------------ who may see what */

/**
 * The courses this actor owns, from the teaching roster. The author's inbox rule takes this list and
 * shows nothing else, so a co-teacher's course does not leak into an owner's inbox and a course the
 * actor does not own cannot be read by naming its id.
 */
export function authoredCourses(
  actorId: string,
  db: LearningHubDB = getDb(),
): { id: string; title: string }[] {
  return db
    .select({ id: courses.id, title: courses.title })
    .from(courseTeachers)
    .innerJoin(courses, eq(courses.id, courseTeachers.courseId))
    .where(
      and(
        eq(courseTeachers.teacherId, actorId),
        eq(courseTeachers.role, 'owner'),
        isNull(courseTeachers.removedAt),
      ),
    )
    .all()
    .map((row) => ({ id: String(row.id), title: row.title }))
}

/**
 * The bank an item lives in, by its stable key: the owner a report routes to and the version the
 * learner answered (LMS-219 rule 2). Null when the item is not in a bank, which is the course
 * author's to answer then.
 */
export function bankOfItem(
  itemKey: string,
  db: LearningHubDB = getDb(),
): { ownerId: string; version: number } | null {
  const [row] = db
    .select({ ownerId: questionBanks.ownerId, version: questionBanks.version })
    .from(questionBankItems)
    .innerJoin(questionBanks, eq(questionBanks.id, questionBankItems.bankId))
    .where(eq(questionBankItems.key, itemKey))
    .all()
  return row ?? null
}
