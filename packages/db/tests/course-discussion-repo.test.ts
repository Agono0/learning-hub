/**
 * The course discussion on a migrated database (spec 20.9, LMS-100 to LMS-103): who may ask, the
 * single accepted answer, what a removal leaves, the appeal window, where a report goes, and the
 * search index answering with a word that only an answer contains.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type * as Answers from '../src/repos/discussion-answers'
import type * as Moderation from '../src/repos/discussion-moderation'
import type * as Questions from '../src/repos/discussion-questions'
import type * as Search from '../src/repos/discussion-search'
import type * as Schema from '../src/schema'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-disc-')), 'r.db')

let db: import('../src/index').LearningHubDB
let schema: typeof Schema
let questions: typeof Questions
let answers: typeof Answers
let moderation: typeof Moderation
let search: typeof Search

let courseId = 0
let otherCourseId = 0
let lessonId = 0
const NOW = 1_800_000_000_000

beforeAll(async () => {
  db = (await import('../src/index')).getDb()
  schema = await import('../src/schema')
  questions = await import('../src/repos/discussion-questions')
  answers = await import('../src/repos/discussion-answers')
  moderation = await import('../src/repos/discussion-moderation')
  search = await import('../src/repos/discussion-search')
  const track = db.insert(schema.tracks).values({ title: 'Art' }).returning().all()[0]!
  const makeCourse = (title: string) => {
    const id = db.insert(schema.courses).values({ trackId: track.id, title }).returning().all()[0]!
      .id
    const unit = db
      .insert(schema.units)
      .values({ courseId: id, title: 'Unit' })
      .returning()
      .all()[0]!
    const lesson = db
      .insert(schema.lessons)
      .values({ unitId: unit.id, title: 'Lesson' })
      .returning()
      .all()[0]!
    return { id, lessonId: lesson.id }
  }
  const first = makeCourse('Drawing')
  courseId = first.id
  lessonId = first.lessonId
  otherCourseId = makeCourse('Painting').id
  db.insert(schema.enrollments).values({ courseId, userId: 'learner', state: 'active' }).run()
  db.insert(schema.enrollments).values({ courseId, userId: 'quiet', state: 'active' }).run()
  db.insert(schema.courseTeachers)
    .values({
      courseId,
      teacherId: 'teacher',
      teacherName: 'Teacher',
      role: 'owner',
      addedAt: NOW,
      addedBy: 'teacher',
    })
    .run()
})

describe('asking', () => {
  it('refuses a learner who is not enrolled and a lesson that is not in the course', () => {
    expect(
      questions.askQuestion(
        {
          courseId,
          lessonId,
          authorId: 'stranger',
          body: 'Why?',
          anonymous: false,
          enrolled: false,
        },
        NOW,
      ),
    ).toEqual({ ok: false, refused: 'not-enrolled' })
    expect(
      questions.askQuestion(
        {
          courseId: otherCourseId,
          lessonId,
          authorId: 'learner',
          body: 'Why?',
          anonymous: false,
          enrolled: true,
        },
        NOW,
      ),
    ).toEqual({ ok: false, refused: 'unknown-lesson' })
  })

  it('stores an enrolled learner question with its lesson and block', () => {
    const res = questions.askQuestion(
      {
        courseId,
        lessonId,
        blockId: 'b7',
        authorId: 'learner',
        body: 'Why does the second example use the past tense?',
        anonymous: true,
        enrolled: true,
      },
      NOW,
    )
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.question.lessonId).toBe(String(lessonId))
    expect(res.question.blockId).toBe('b7')
    expect(questions.questionById(res.question.id)?.anonymous).toBe(true)
  })

  it('hides an anonymous asker from a learner and shows them to a teacher', () => {
    const anon = db
      .select()
      .from(schema.courseQuestions)
      .all()
      .find((q) => q.anonymous)!
    const asLearner = questions.readQuestions({
      courseId,
      lessonId,
      viewer: { kind: 'learner', enrolled: true },
      viewerId: 'quiet',
    })
    expect(asLearner.find((t) => t.id === anon.id)?.askedBy).toBe('learner')
    const asTeacher = questions.readQuestions({
      courseId,
      lessonId,
      viewer: { kind: 'teacher' },
      viewerId: 'teacher',
    })
    expect(asTeacher.find((t) => t.id === anon.id)?.askedBy).toBe('learner')
    expect(asTeacher.find((t) => t.id === anon.id)?.mine).toBe(false)
  })
})

describe('answers and the accepted mark', () => {
  let questionId = ''

  beforeAll(() => {
    const res = questions.askQuestion(
      {
        courseId,
        lessonId,
        authorId: 'learner',
        body: 'What is the difference between a tone and a shade?',
        anonymous: false,
        enrolled: true,
      },
      NOW,
    )
    if (res.ok) questionId = res.question.id
  })

  it('refuses an empty answer and stores a teacher answer as the server said', () => {
    expect(
      answers.postAnswer({ questionId, authorId: 'learner', body: '  ', teacher: false }),
    ).toEqual({ ok: false, refused: 'empty' })
    const res = answers.postAnswer(
      { questionId, authorId: 'teacher', body: 'A tone is mixed with grey.', teacher: true },
      db,
    )
    expect(res.ok && res.answer.teacher).toBe(true)
  })

  it('keeps exactly one accepted answer when the mark moves', () => {
    answers.postAnswer(
      { questionId, authorId: 'quiet', body: 'A tone is duller.', teacher: false },
      db,
    )
    const rows = db
      .select()
      .from(schema.courseAnswers)
      .all()
      .filter((a) => a.questionId === questionId)
    expect(rows.length).toBe(2)
    expect(
      answers.acceptAnswer({
        questionId,
        answerId: rows[0]!.id,
        actorId: 'learner',
        teacher: false,
      }),
    ).toEqual({ ok: true, answerId: rows[0]!.id })
    expect(
      answers.acceptAnswer({
        questionId,
        answerId: rows[1]!.id,
        actorId: 'learner',
        teacher: false,
      }),
    ).toEqual({ ok: true, answerId: rows[1]!.id })
    const accepted = db
      .select()
      .from(schema.courseAnswers)
      .all()
      .filter((a) => a.questionId === questionId && a.accepted)
    expect(accepted).toHaveLength(1)
    expect(accepted[0]!.id).toBe(rows[1]!.id)
  })

  it('refuses the mark to someone who is neither the asker nor a teacher', () => {
    const target = db
      .select()
      .from(schema.courseAnswers)
      .all()
      .find((a) => a.questionId === questionId)!
    expect(
      answers.acceptAnswer({ questionId, answerId: target.id, actorId: 'quiet', teacher: false }),
    ).toEqual({ ok: false, refused: 'no-power' })
  })

  it('orders the accepted answer first and names it', () => {
    const thread = questions
      .readQuestions({ courseId, lessonId, viewer: { kind: 'teacher' }, viewerId: 'teacher' })
      .find((t) => t.id === questionId)!
    expect(thread.answers[0]!.accepted).toBe(true)
    expect(thread.acceptedAnswerId).toBe(thread.answers[0]!.id)
  })
})

describe('removal, appeal and report', () => {
  let questionId = ''
  let answerId = ''

  beforeAll(() => {
    const q = questions.askQuestion(
      {
        courseId,
        lessonId,
        authorId: 'quiet',
        body: 'A question that will be removed.',
        anonymous: false,
        enrolled: true,
      },
      NOW,
    )
    if (q.ok) questionId = q.question.id
    const a = answers.postAnswer(
      { questionId, authorId: 'learner', body: 'An answer to remove.', teacher: false },
      db,
    )
    if (a.ok) answerId = a.answer.id
  })

  it('refuses a teacher of another course', () => {
    expect(
      moderation.discussionRemoveItem({
        itemId: questionId,
        itemKind: 'question',
        courseId,
        reason: 'off-topic',
        actorId: 'outsider',
        teacherCourseIds: [String(otherCourseId)],
      }),
    ).toEqual({ ok: false, refused: 'not-a-teacher-of-this-course' })
  })

  it('removes an accepted answer, unaccepts it, empties it, and records no content', () => {
    answers.acceptAnswer({ questionId, answerId, actorId: 'quiet', teacher: false })
    const res = moderation.discussionRemoveItem(
      {
        itemId: answerId,
        itemKind: 'answer',
        courseId,
        reason: 'quiz-answers',
        actorId: 'teacher',
        teacherCourseIds: [String(courseId)],
      },
      db,
    )
    expect(res.ok).toBe(true)
    const row = db
      .select()
      .from(schema.courseAnswers)
      .all()
      .find((a) => a.id === answerId)!
    expect(row.accepted).toBe(false)
    expect(row.body).toBe('')
    expect(row.removedAt).not.toBeNull()
    const removal = moderation.removalFor(answerId, 'answer')!
    expect(Object.keys(removal)).not.toContain('body')
    expect(removal.reason).toBe('quiz-answers')
  })

  it('lets the author appeal once inside fourteen days and not after', () => {
    const removal = moderation.removalFor(answerId, 'answer')!
    // The clock the window is measured from is the removal's own time, not the test's constant.
    const base = removal.createdAt
    expect(
      moderation.appealRemoval({ removalId: removal.id, appellantId: 'quiet', at: base + 1000 }),
    ).toEqual({
      ok: false,
      refused: 'not-yours',
    })
    expect(
      moderation.appealRemoval({
        removalId: removal.id,
        appellantId: 'learner',
        at: base + 15 * 24 * 3600 * 1000,
      }),
    ).toEqual({ ok: false, refused: 'too-late' })
    expect(
      moderation.appealRemoval({ removalId: removal.id, appellantId: 'learner', at: base + 1000 })
        .ok,
    ).toBe(true)
    expect(
      moderation.appealRemoval({ removalId: removal.id, appellantId: 'learner', at: base + 2000 }),
    ).toEqual({
      ok: false,
      refused: 'already-appealed',
    })
  })

  it('routes a report to the course teachers and stores it once', () => {
    const res = moderation.reportItem(
      {
        itemId: questionId,
        itemKind: 'question',
        courseId,
        reporterId: 'learner',
        reason: 'harassment',
      },
      db,
    )
    expect(res.ok && res.to.to).toBe('course-teachers')
    expect(res.ok && res.to.ids).toEqual(['teacher'])
    expect(
      moderation.reportItem({
        itemId: questionId,
        itemKind: 'question',
        courseId,
        reporterId: 'learner',
      }),
    ).toEqual({ ok: false, refused: 'already-reported' })
    expect(moderation.discussionOpenReports(courseId)).toHaveLength(1)
  })
})

describe('search over the index', () => {
  let courseId2 = 0
  let lessonId2 = 0

  beforeAll(() => {
    const track = db.select().from(schema.tracks).all()[0]!
    const id = db
      .insert(schema.courses)
      .values({ trackId: track.id, title: 'Search course' })
      .returning()
      .all()[0]!.id
    const unit = db.insert(schema.units).values({ courseId: id, title: 'U' }).returning().all()[0]!
    const lesson = db
      .insert(schema.lessons)
      .values({ unitId: unit.id, title: 'L' })
      .returning()
      .all()[0]!
    courseId2 = id
    lessonId2 = lesson.id
    db.insert(schema.enrollments)
      .values({ courseId: id, userId: 'searcher', state: 'active' })
      .run()
  })

  it('finds a question by a word that only an answer contains, inside one course', () => {
    const q = questions.askQuestion(
      {
        courseId: courseId2,
        lessonId: lessonId2,
        authorId: 'searcher',
        body: 'How do I mix green?',
        anonymous: false,
        enrolled: true,
      },
      NOW,
    )
    expect(q.ok).toBe(true)
    if (!q.ok) return
    answers.postAnswer(
      {
        questionId: q.question.id,
        authorId: 'searcher',
        body: 'Add a little ochre to the blue.',
        teacher: false,
      },
      db,
    )
    const res = search.searchDiscussion({ courseId: courseId2, query: 'ochre' })
    expect(res.mode).toBe('fts5')
    expect(res.hits.map((h) => h.questionId)).toEqual([q.question.id])
    expect(search.searchDiscussion({ courseId, query: 'ochre' }).hits).toEqual([])
  })

  it('drops a removed question from the index at once', () => {
    const target = db
      .select()
      .from(schema.courseQuestions)
      .all()
      .find((q) => q.courseId === courseId2)!
    moderation.discussionRemoveItem(
      {
        itemId: target.id,
        itemKind: 'question',
        courseId: courseId2,
        reason: 'off-topic',
        actorId: 'teacher',
        teacherCourseIds: [String(courseId2)],
      },
      db,
    )
    expect(search.searchDiscussion({ courseId: courseId2, query: 'ochre' }).hits).toEqual([])
  })
})
