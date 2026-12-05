/**
 * Finding an answer that already exists (spec 20.9, LMS-102). The rules live in
 * `packages/core/src/discussion/search.ts`; this file finds the candidates and lets the rule module
 * shape and rank them, so the result a person reads is the rule's result and not a second opinion.
 *
 * The candidates come from the FTS index migration 710 maintains (`fts_course_discussion`), which
 * holds one row per live question: its own words and the words of the answers it received. So a
 * question is found by a phrase that only appears in an answer, which is the point of the feature.
 * A build without FTS5 answers from the same rows in one scan of the course, and says so with
 * `mode`, exactly as `searchAll` does for the global index.
 */
import { sql } from 'drizzle-orm'
import {
  search,
  showsSearch,
  type SearchAnswer,
  type SearchHit,
  type SearchQuestion,
} from '@learning-hub/core/discussion'
import { getDb, type LearningHubDB } from '../client'
import { courseAnswers, courseQuestions } from '../schema'
import { ftsExpression } from './search'

export interface DiscussionSearchResult {
  /** Which engine answered: the index, or a scan of one course's rows. */
  mode: 'fts5' | 'scan'
  hits: SearchHit[]
}

function hasIndex(db: LearningHubDB): boolean {
  try {
    return (
      db.all<{ name: string }>(
        sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'fts_course_discussion'`,
      ).length > 0
    )
  } catch {
    return false
  }
}

/** Every live question and answer of one course, in the shapes the rule module reads. */
function courseRows(
  courseId: number,
  db: LearningHubDB,
): { questions: SearchQuestion[]; answers: SearchAnswer[] } {
  const questionRows = db
    .select()
    .from(courseQuestions)
    .where(sql`${courseQuestions.courseId} = ${courseId}`)
    .all()
  const answerRows =
    questionRows.length === 0
      ? []
      : db
          .select()
          .from(courseAnswers)
          .where(
            sql`${courseAnswers.questionId} IN (${sql.join(
              questionRows.map((q) => sql`${q.id}`),
              sql`, `,
            )})`,
          )
          .all()
  return {
    questions: questionRows.map((q) => ({
      id: q.id,
      courseId: String(q.courseId),
      lessonId: String(q.lessonId),
      body: q.body,
      anonymous: q.anonymous,
      authorId: q.authorId,
      removedAt: q.removedAt ?? undefined,
    })),
    answers: answerRows.map((a) => ({
      id: a.id,
      questionId: a.questionId,
      body: a.body,
      accepted: a.accepted,
      removedAt: a.removedAt ?? undefined,
    })),
  }
}

/**
 * Search stays inside one course and never crosses into another. `query` is the words a person
 * typed; the index narrows the candidates and `search()` decides the order and the shape.
 */
export function searchDiscussion(
  input: { courseId: number; query: string; limit?: number },
  db: LearningHubDB = getDb(),
): DiscussionSearchResult {
  const rows = courseRows(input.courseId, db)
  const limit = input.limit ?? 20
  const terms = input.query.trim()
  if (terms === '') return { mode: hasIndex(db) ? 'fts5' : 'scan', hits: [] }

  let candidates = rows.questions
  let mode: DiscussionSearchResult['mode'] = 'scan'
  const match = ftsExpression(terms)
  if (match !== '' && hasIndex(db)) {
    try {
      const refs = db.all<{ ref: string }>(
        sql`SELECT ref FROM fts_course_discussion WHERE fts_course_discussion MATCH ${match} AND course = ${input.courseId}`,
      )
      const wanted = new Set(refs.map((r) => r.ref))
      // An index that answered means the candidate set is the index's; an empty one is an honest
      // empty result, not a reason to scan everything and pretend the index spoke.
      candidates = rows.questions.filter((q) => wanted.has(q.id))
      mode = 'fts5'
    } catch {
      candidates = rows.questions
      mode = 'scan'
    }
  }

  const hits = search({
    query: terms,
    courseId: String(input.courseId),
    questions: candidates,
    answers: rows.answers,
  })
  return { mode, hits: hits.slice(0, Math.max(1, Math.min(50, limit))) }
}

/** A course with fewer than ten questions shows the list instead of a search box (LMS-102 rule 8). */
export function courseShowsSearch(courseId: number, db: LearningHubDB = getDb()): boolean {
  const count = db
    .select()
    .from(courseQuestions)
    .where(sql`${courseQuestions.courseId} = ${courseId} AND ${courseQuestions.removedAt} IS NULL`)
    .all().length
  return showsSearch(count)
}
