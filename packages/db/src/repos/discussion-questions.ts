/**
 * Questions on a lesson (spec 20.9, LMS-100). The rules live in
 * `packages/core/src/discussion/questions.ts`; this file stores what they decide: the caps, the
 * fifteen minute window, the anonymous read rule and the similar-question offer.
 *
 * `readQuestions` is the one read the panel and the moderator view share: it applies `view()` per
 * question with the verified viewer, so anonymity is decided once, on the server, in the rule
 * module's own function rather than in a column the client can ask for.
 */
import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm'
import {
  ask,
  edit,
  removeByAuthor,
  similarOpen,
  view,
  type AskRefusal,
  type Question,
  type Viewer,
} from '@learning-hub/core/discussion'
import type { Reason } from '@learning-hub/core/discussion'
import { getDb, type LearningHubDB } from '../client'
import {
  courseAnswers,
  courseQuestions,
  discussionRemovals,
  lessons,
  units,
  type CourseQuestionRow,
} from '../schema'

/** An id in the shape the rest of this package mints: a short prefix and twelve random bytes. */
export function newDiscussionId(prefix: 'q' | 'a' | 'rm' | 'ap' | 'rp'): string {
  const b = new Uint8Array(12)
  globalThis.crypto.getRandomValues(b)
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

/** The stored row as the rule module's `Question`. Ids are text there, so the numbers are written. */
export function toQuestion(row: CourseQuestionRow): Question {
  return {
    id: row.id,
    courseId: String(row.courseId),
    lessonId: String(row.lessonId),
    blockId: row.blockId ?? undefined,
    authorId: row.authorId,
    body: row.body,
    anonymous: row.anonymous,
    at: row.createdAt,
    editedAt: row.editedAt ?? undefined,
    removedAt: row.removedAt ?? undefined,
  }
}

/** A question always belongs to a lesson of its own course: the pair is checked, not assumed. */
export function lessonInCourse(
  lessonId: number,
  courseId: number,
  db: LearningHubDB = getDb(),
): boolean {
  const row = db
    .select({ id: lessons.id })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(and(eq(lessons.id, lessonId), eq(units.courseId, courseId)))
    .all()[0]
  return row !== undefined
}

export interface AskQuestionInput {
  courseId: number
  lessonId: number
  blockId?: string | null
  authorId: string
  body: string
  anonymous: boolean
  /** True when the author holds an active enrolment on this course (LMS-100 rule 3). */
  enrolled: boolean
}

export type AskQuestionFailure = AskRefusal | 'unknown-lesson'

export function askQuestion(
  input: AskQuestionInput,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; question: Question } | { ok: false; refused: AskQuestionFailure } {
  if (!lessonInCourse(input.lessonId, input.courseId, db))
    return { ok: false, refused: 'unknown-lesson' }
  const decided = ask({
    id: newDiscussionId('q'),
    courseId: String(input.courseId),
    lessonId: String(input.lessonId),
    blockId: input.blockId ?? undefined,
    authorId: input.authorId,
    body: input.body,
    anonymous: input.anonymous,
    at: now,
    enrolled: input.enrolled,
  })
  if (!decided.ok) return decided
  const q = decided.question
  db.insert(courseQuestions)
    .values({
      id: q.id,
      courseId: input.courseId,
      lessonId: input.lessonId,
      blockId: input.blockId ?? null,
      authorId: q.authorId,
      body: q.body,
      anonymous: q.anonymous,
      createdAt: q.at,
    })
    .run()
  return decided
}

export function questionById(id: string, db: LearningHubDB = getDb()): CourseQuestionRow | null {
  return db.select().from(courseQuestions).where(eq(courseQuestions.id, id)).all()[0] ?? null
}

/** The author edits inside the window and a teacher edits after it, with the edit marked. */
export function editQuestion(
  input: {
    id: string
    body: string
    at: number
    editor: { kind: 'author' } | { kind: 'teacher' }
  },
  db: LearningHubDB = getDb(),
):
  | { ok: true; question: Question }
  | { ok: false; refused: 'not-found' | 'too-long' | 'empty' | 'window-closed' } {
  const row = questionById(input.id, db)
  if (!row || row.removedAt !== null) return { ok: false, refused: 'not-found' }
  const decided = edit({
    question: toQuestion(row),
    body: input.body,
    at: input.at,
    editor: input.editor,
  })
  if (!decided.ok) return decided
  db.update(courseQuestions)
    .set({ body: decided.question.body, editedAt: input.at })
    .where(eq(courseQuestions.id, input.id))
    .run()
  return decided
}

/** A question removed by its author leaves a line and no text (LMS-100 rule 8). */
export function removeOwnQuestion(
  input: { id: string; authorId: string; at: number },
  db: LearningHubDB = getDb(),
): { ok: true } | { ok: false; refused: 'not-found' | 'not-yours' } {
  const row = questionById(input.id, db)
  if (!row || row.removedAt !== null) return { ok: false, refused: 'not-found' }
  if (row.authorId !== input.authorId) return { ok: false, refused: 'not-yours' }
  const after = removeByAuthor(toQuestion(row), input.at)
  db.update(courseQuestions)
    .set({ body: after.body, removedAt: after.removedAt })
    .where(eq(courseQuestions.id, input.id))
    .run()
  return { ok: true }
}

/** The open questions on one lesson, for the duplicate offer (LMS-100 rule 6). */
export function openQuestionsForLesson(lessonId: number, db: LearningHubDB = getDb()): Question[] {
  return db
    .select()
    .from(courseQuestions)
    .where(and(eq(courseQuestions.lessonId, lessonId), isNull(courseQuestions.removedAt)))
    .orderBy(asc(courseQuestions.createdAt))
    .all()
    .map(toQuestion)
}

/** Open questions on the same lesson that look alike, offered before the learner posts. */
export function similarOpenQuestions(
  input: { body: string; lessonId: number },
  db: LearningHubDB = getDb(),
): Question[] {
  return similarOpen({
    body: input.body,
    lessonId: String(input.lessonId),
    questions: openQuestionsForLesson(input.lessonId, db),
  })
}

/** How many live questions a course has: a small course shows the list, not a search box. */
export function countCourseQuestions(courseId: number, db: LearningHubDB = getDb()): number {
  return db
    .select({ id: courseQuestions.id })
    .from(courseQuestions)
    .where(and(eq(courseQuestions.courseId, courseId), isNull(courseQuestions.removedAt)))
    .all().length
}

export interface AnswerThread {
  id: string
  body: string
  teacher: boolean
  accepted: boolean
  at: number
  editedAt: number | null
  /** A removed answer shows the placeholder with its reason and no text. */
  removed: boolean
  removalReason: Reason | null
  /** The removal row, so its author can appeal it. Null when nothing was removed. */
  removalId: string | null
  authorId: string
}

export interface QuestionThread {
  id: string
  lessonId: string
  blockId: string | null
  removed: boolean
  /** Null when removed: the placeholder is the whole row. */
  body: string | null
  /** 'learner' when the asker is anonymous to this viewer, the account id otherwise. */
  askedBy: 'learner' | string
  anonymous: boolean
  at: number
  editedAt: number | null
  removalReason: Reason | null
  /** The removal row, so its author can appeal it. Null when nothing was removed. */
  removalId: string | null
  /** The viewer wrote it. Never says who else did. */
  mine: boolean
  answers: AnswerThread[]
  acceptedAnswerId: string | null
}

/**
 * The thread a viewer may read, newest question first. `view()` decides what each question shows;
 * a question the viewer may not read is left out entirely rather than shown empty.
 */
export function readQuestions(
  input: { courseId: number; lessonId?: number; viewer: Viewer; viewerId: string },
  db: LearningHubDB = getDb(),
): QuestionThread[] {
  const where =
    input.lessonId === undefined
      ? eq(courseQuestions.courseId, input.courseId)
      : and(
          eq(courseQuestions.courseId, input.courseId),
          eq(courseQuestions.lessonId, input.lessonId),
        )
  const rows = db
    .select()
    .from(courseQuestions)
    .where(where)
    .orderBy(desc(courseQuestions.createdAt), desc(courseQuestions.id))
    .all()
  if (rows.length === 0) return []
  const ids = rows.map((r) => r.id)
  const answerRows = db
    .select()
    .from(courseAnswers)
    .where(inArray(courseAnswers.questionId, ids))
    .orderBy(asc(courseAnswers.createdAt), asc(courseAnswers.id))
    .all()
  const removalRows = db
    .select()
    .from(discussionRemovals)
    .where(inArray(discussionRemovals.itemId, ids))
    .all()
  const removalByItem = new Map(
    removalRows.filter((r) => r.itemKind === 'question').map((r) => [r.itemId, r]),
  )
  const answerRemovalByItem = new Map(
    removalRows.filter((r) => r.itemKind === 'answer').map((r) => [r.itemId, r]),
  )

  const threads: QuestionThread[] = []
  for (const row of rows) {
    const question = toQuestion(row)
    const seen = view(question, input.viewer)
    if (!seen.ok) continue
    const mine = row.authorId === input.viewerId
    const answers: AnswerThread[] = answerRows
      .filter((a) => a.questionId === row.id)
      .map((a) => {
        const removal = answerRemovalByItem.get(a.id)
        return {
          id: a.id,
          body: a.removedAt === null ? a.body : '',
          teacher: a.teacherAnswer,
          accepted: a.accepted,
          at: a.createdAt,
          editedAt: a.editedAt,
          removed: a.removedAt !== null,
          removalReason: removal?.reason ?? null,
          removalId: removal?.id ?? null,
          authorId: a.authorId,
        }
      })
      // Accepted first, then a teacher's answer, then time; never by votes.
      .sort((a, b) => {
        if (a.accepted !== b.accepted) return a.accepted ? -1 : 1
        if (a.teacher !== b.teacher) return a.teacher ? -1 : 1
        return a.at - b.at
      })
    threads.push({
      id: row.id,
      lessonId: String(row.lessonId),
      blockId: row.blockId,
      removed: seen.removed,
      body: seen.removed ? null : seen.body,
      askedBy: seen.removed ? (row.anonymous ? 'learner' : row.authorId) : seen.askedBy,
      anonymous: row.anonymous,
      at: row.createdAt,
      editedAt: row.editedAt,
      removalReason: removalByItem.get(row.id)?.reason ?? null,
      removalId: removalByItem.get(row.id)?.id ?? null,
      mine,
      answers,
      acceptedAnswerId: answers.find((a) => a.accepted && !a.removed)?.id ?? null,
    })
  }
  return threads
}
