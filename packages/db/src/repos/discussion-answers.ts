/**
 * Answers, the accepted answer and the teacher's unanswered list (spec 20.9, LMS-101). The rules
 * live in `packages/core/src/discussion/answers.ts`; this file stores what they decide and makes the
 * one state they forbid impossible: a question holds at most one accepted answer, and moving the
 * mark is one transaction because the partial unique index would otherwise refuse the second write.
 */
import { and, asc, eq, inArray, isNull } from 'drizzle-orm'
import {
  ANSWER_EDIT_WINDOW_MS,
  UNANSWERED_AFTER_MS,
  accept,
  answer,
  editAnswer as editAnswerRule,
  unanswered,
  type Answer,
  type AnswerRefusal,
} from '@learning-hub/core/discussion'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import { courseAnswers, courseQuestions, type CourseAnswerRow } from '../schema'
import { newDiscussionId, questionById } from './discussion-questions'

/** The stored row as the rule module's `Answer`. */
export function toAnswer(row: CourseAnswerRow): Answer {
  return {
    id: row.id,
    questionId: row.questionId,
    authorId: row.authorId,
    body: row.body,
    teacher: row.teacherAnswer,
    accepted: row.accepted,
    at: row.createdAt,
    editedAt: row.editedAt ?? undefined,
  }
}

export function answerById(id: string, db: LearningHubDB = getDb()): CourseAnswerRow | null {
  return db.select().from(courseAnswers).where(eq(courseAnswers.id, id)).all()[0] ?? null
}

/** Every answer on a question, live or removed: the rules need the accepted mark even when removed. */
export function answersForQuestion(
  questionId: string,
  db: LearningHubDB = getDb(),
): CourseAnswerRow[] {
  return db
    .select()
    .from(courseAnswers)
    .where(eq(courseAnswers.questionId, questionId))
    .orderBy(asc(courseAnswers.createdAt), asc(courseAnswers.id))
    .all()
}

export type PostAnswerFailure = AnswerRefusal | 'unknown-question' | 'removed-question'

/**
 * Anyone in the course answers, up to two thousand characters. `teacher` is the author's role at the
 * course as the server resolved it, never a field from the request: the label on the answer is the
 * server's statement about itself.
 */
export function postAnswer(
  input: {
    questionId: string
    authorId: string
    body: string
    teacher: boolean
    at?: number
  },
  db: LearningHubDB = getDb(),
): { ok: true; answer: Answer } | { ok: false; refused: PostAnswerFailure } {
  const question = questionById(input.questionId, db)
  if (!question) return { ok: false, refused: 'unknown-question' }
  if (question.removedAt !== null) return { ok: false, refused: 'removed-question' }
  const decided = answer({
    id: newDiscussionId('a'),
    questionId: input.questionId,
    authorId: input.authorId,
    body: input.body,
    teacher: input.teacher,
    at: input.at ?? Date.now(),
  })
  if (!decided.ok) return decided
  const a = decided.answer
  db.insert(courseAnswers)
    .values({
      id: a.id,
      questionId: a.questionId,
      authorId: a.authorId,
      body: a.body,
      teacherAnswer: a.teacher,
      accepted: false,
      createdAt: a.at,
    })
    .run()
  return decided
}

/**
 * Accepting moves the mark. The power to do it is the caller's: the asker of that question, or a
 * teacher of that course. `accept()` moves the mark and says no score changed, so this function
 * writes no score, streak, badge or league row either (LMS-101 rule 3).
 */
export function acceptAnswer(
  input: { questionId: string; answerId: string; actorId: string; teacher: boolean; at?: number },
  db: LearningHubDB = getDb(),
): { ok: true; answerId: string } | { ok: false; refused: 'no-power' | 'not-found' } {
  const question = questionById(input.questionId, db)
  if (!question || question.removedAt !== null) return { ok: false, refused: 'not-found' }
  const asker = question.authorId === input.actorId
  if (!asker && !input.teacher) return { ok: false, refused: 'no-power' }
  const rows = answersForQuestion(input.questionId, db).filter((r) => r.removedAt === null)
  const decided = accept({
    answers: rows.map(toAnswer),
    answerId: input.answerId,
    by: asker ? { kind: 'asker' } : { kind: 'teacher' },
  })
  if (!decided.ok) return { ok: false, refused: decided.refused }
  withTransaction((tx) => {
    // Clear the old mark first: the partial unique index allows one accepted row per question.
    tx.update(courseAnswers)
      .set({ accepted: false })
      .where(and(eq(courseAnswers.questionId, input.questionId), eq(courseAnswers.accepted, true)))
      .run()
    tx.update(courseAnswers)
      .set({ accepted: true })
      .where(eq(courseAnswers.id, input.answerId))
      .run()
  }, db)
  return { ok: true, answerId: input.answerId }
}

/** The author edits inside the window; after it only a teacher does, and the edit is marked. */
export function editAnswer(
  input: {
    answerId: string
    body: string
    at: number
    editor: { kind: 'author' } | { kind: 'teacher' }
  },
  db: LearningHubDB = getDb(),
):
  | { ok: true; answer: Answer }
  | { ok: false; refused: 'not-found' | 'too-long' | 'empty' | 'window-closed' } {
  const row = answerById(input.answerId, db)
  if (!row || row.removedAt !== null) return { ok: false, refused: 'not-found' }
  const decided = editAnswerRule({
    answer: toAnswer(row),
    body: input.body,
    at: input.at,
    editor: input.editor,
  })
  if (!decided.ok) return decided
  db.update(courseAnswers)
    .set({ body: decided.answer.body, editedAt: input.at })
    .where(eq(courseAnswers.id, input.answerId))
    .run()
  return decided
}

export interface UnansweredRow {
  questionId: string
  lessonId: string
  /** Days it has waited, so the queue leads with the wait rather than with a date. */
  waitedDays: number
  answers: number
}

/**
 * The teacher's unanswered list (LMS-101 rule 8): a live question with no live answer, seven days
 * old or more, oldest first. It is computed on read from the same rows the panel reads, so a
 * question answered a minute ago cannot still appear here.
 */
export function unansweredQuestions(
  input: { courseId: number; now?: number },
  db: LearningHubDB = getDb(),
): UnansweredRow[] {
  const now = input.now ?? Date.now()
  const questions = db
    .select()
    .from(courseQuestions)
    .where(and(eq(courseQuestions.courseId, input.courseId), isNull(courseQuestions.removedAt)))
    .orderBy(asc(courseQuestions.createdAt))
    .all()
  if (questions.length === 0) return []
  const answers = db
    .select()
    .from(courseAnswers)
    .where(
      inArray(
        courseAnswers.questionId,
        questions.map((q) => q.id),
      ),
    )
    .all()
  const live = answers.filter((a) => a.removedAt === null)
  return questions
    .map((q) => ({
      row: q,
      mine: live.filter((a) => a.questionId === q.id),
    }))
    .filter(({ row, mine }) =>
      unanswered({ questionAt: row.createdAt, answers: mine.map(toAnswer), now }),
    )
    .map(({ row, mine }) => ({
      questionId: row.id,
      lessonId: String(row.lessonId),
      waitedDays: Math.floor((now - row.createdAt) / (24 * 60 * 60 * 1000)),
      answers: mine.length,
    }))
}

/** Exported so a route can state the window it enforces without restating the number. */
export const ANSWER_WINDOW_MS = ANSWER_EDIT_WINDOW_MS
/** Exported for the same reason: the queue's threshold is the rule module's, not a route's. */
export const UNANSWERED_AFTER = UNANSWERED_AFTER_MS
