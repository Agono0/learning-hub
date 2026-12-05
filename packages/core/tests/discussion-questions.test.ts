/** Asking a question on a lesson (LMS-100): the caps, the windows and who sees what. */
import { describe, expect, it } from 'vitest'
import {
  ANONYMOUS_LINE,
  QUESTION_EDIT_WINDOW_MS,
  QUESTION_MAX,
  REMOVED_LINE,
  ask,
  checkQuestion,
  edit,
  removeByAuthor,
  similarOpen,
  view,
  type Question,
} from '../src/discussion/questions'

const question = (over: Partial<Question> = {}): Question => ({
  id: 'q1',
  courseId: 'c1',
  lessonId: 'l1',
  blockId: 'b2',
  authorId: 'u1',
  body: 'Why does the second example use the past tense?',
  anonymous: false,
  at: 1000,
  ...over,
})

describe('asking', () => {
  it('refuses a learner who is not enrolled and a question over a thousand characters', () => {
    expect(
      ask({
        id: 'q1',
        courseId: 'c1',
        lessonId: 'l1',
        authorId: 'u1',
        body: 'Why?',
        anonymous: false,
        at: 1,
        enrolled: false,
      }),
    ).toEqual({ ok: false, refused: 'not-enrolled' })
    expect(checkQuestion({ body: 'x'.repeat(QUESTION_MAX + 1) })).toBe('too-long')
    expect(checkQuestion({ body: '   ' })).toBe('empty')
  })

  it('keeps the lesson and the block with the question', () => {
    const out = ask({
      id: 'q1',
      courseId: 'c1',
      lessonId: 'l1',
      blockId: 'b2',
      authorId: 'u1',
      body: 'Why?',
      anonymous: true,
      at: 1,
      enrolled: true,
    })
    expect(out.ok && out.question.lessonId).toBe('l1')
    expect(out.ok && out.question.blockId).toBe('b2')
  })

  it('says in one line what anonymous means', () => {
    expect(ANONYMOUS_LINE.en).toContain('teacher still sees')
    expect(ANONYMOUS_LINE.ar).toContain('يرى معلمك')
  })
})

describe('who reads a question', () => {
  it('shows a lesson and block to an enrolled learner and hides an anonymous author from them', () => {
    const out = view(question({ anonymous: true }), { kind: 'learner', enrolled: true })
    expect(out).toEqual({
      ok: true,
      removed: false,
      lessonId: 'l1',
      blockId: 'b2',
      body: question().body,
      askedBy: 'learner',
    })
  })

  it('shows the asker to the teacher even when the question is anonymous', () => {
    const out = view(question({ anonymous: true }), { kind: 'teacher' })
    expect(out.ok && out.removed === false && out.askedBy).toBe('u1')
  })

  it('refuses someone outside the course and an unenrolled learner', () => {
    expect(view(question(), { kind: 'other' })).toEqual({ ok: false, refused: 'not-in-course' })
    expect(view(question(), { kind: 'learner', enrolled: false })).toEqual({
      ok: false,
      refused: 'not-in-course',
    })
  })

  it('leaves a line and no text when the author removed it', () => {
    const removed = removeByAuthor(question(), 2000)
    expect(view(removed, { kind: 'teacher' })).toEqual({ ok: true, removed: true })
    expect(removed.body).toBe('')
    expect(REMOVED_LINE.en).toContain('removed by its author')
  })
})

describe('editing', () => {
  it('lets the author edit inside fifteen minutes and refuses after', () => {
    const inside = edit({
      question: question(),
      body: 'Edited',
      at: 1000 + QUESTION_EDIT_WINDOW_MS,
      editor: { kind: 'author' },
    })
    expect(inside.ok && inside.question.body).toBe('Edited')
    const outside = edit({
      question: question(),
      body: 'Edited',
      at: 1000 + QUESTION_EDIT_WINDOW_MS + 1,
      editor: { kind: 'author' },
    })
    expect(outside).toEqual({ ok: false, refused: 'window-closed' })
  })

  it('lets a teacher edit after the window and marks the edit', () => {
    const out = edit({
      question: question(),
      body: 'Tidied',
      at: 1000 + QUESTION_EDIT_WINDOW_MS * 10,
      editor: { kind: 'teacher' },
    })
    expect(out.ok && out.question.editedAt).toBe(1000 + QUESTION_EDIT_WINDOW_MS * 10)
  })
})

describe('similar open questions', () => {
  it('offers a question that asks nearly the same thing on the same lesson', () => {
    const out = similarOpen({
      body: 'Why does the second example use past tense?',
      lessonId: 'l1',
      questions: [question(), question({ id: 'q2', lessonId: 'l9' })],
    })
    expect(out.map((q) => q.id)).toEqual(['q1'])
  })

  it('offers nothing when the wording shares no real words', () => {
    expect(
      similarOpen({ body: 'Where is the answer key?', lessonId: 'l1', questions: [question()] }),
    ).toEqual([])
  })

  it('never offers a removed question', () => {
    const removed = removeByAuthor(question(), 2000)
    expect(similarOpen({ body: question().body, lessonId: 'l1', questions: [removed] })).toEqual([])
  })
})
