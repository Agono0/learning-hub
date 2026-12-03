/**
 * Asking a question on a lesson (spec 20.09 LMS-100).
 *
 * A question is attached to a lesson and optionally to a block, and the lesson
 * is always shown with it, so an answer is not a guess about context. Only an
 * enrolled learner asks, and only the course's teachers and enrolled learners
 * read it. A learner may ask anonymously to other learners, and the teacher
 * still sees who asked, which the composer says in one line. Before posting,
 * similar open questions on the same lesson are offered. A question can be
 * edited for fifteen minutes, after which only a teacher may edit it and the
 * edit is marked. A question removed by its author leaves a line and no text.
 *
 * Pure: the caller stores questions.
 */

export const QUESTION_MAX = 1000
export const QUESTION_EDIT_WINDOW_MS = 15 * 60 * 1000

export interface Question {
  id: string
  courseId: string
  lessonId: string
  blockId?: string
  authorId: string
  body: string
  anonymous: boolean
  at: number
  editedAt?: number
  removedAt?: number
}

export type AskRefusal = 'not-enrolled' | 'too-long' | 'empty'

export function checkQuestion(input: { body: string }): AskRefusal | null {
  if (input.body.trim() === '') return 'empty'
  if (input.body.length > QUESTION_MAX) return 'too-long'
  return null
}

export function ask(input: {
  id: string
  courseId: string
  lessonId: string
  blockId?: string
  authorId: string
  body: string
  anonymous: boolean
  at: number
  enrolled: boolean
}): { ok: true; question: Question } | { ok: false; refused: AskRefusal } {
  if (!input.enrolled) return { ok: false, refused: 'not-enrolled' }
  const check = checkQuestion({ body: input.body })
  if (check) return { ok: false, refused: check }
  return {
    ok: true,
    question: {
      id: input.id,
      courseId: input.courseId,
      lessonId: input.lessonId,
      blockId: input.blockId,
      authorId: input.authorId,
      body: input.body,
      anonymous: input.anonymous,
      at: input.at,
    },
  }
}

/** The composer says, in one line, what anonymous means. */
export const ANONYMOUS_LINE: Record<'en' | 'ar', string> = {
  en: 'Your name is hidden from other learners. Your teacher still sees who asked.',
  ar: 'اسمك مخفي عن المتعلمين الآخرين. يرى معلمك من طرح السؤال.',
}

export type Viewer =
  { kind: 'teacher' } | { kind: 'learner'; enrolled: boolean } | { kind: 'other' }

export type QuestionView =
  | { ok: false; refused: 'not-in-course' }
  | { ok: true; removed: true }
  | {
      ok: true
      removed: false
      lessonId: string
      blockId?: string
      body: string
      askedBy: 'learner' | string
    }

/** A question shows its lesson and block, and only people in the course read it. */
export function view(question: Question, viewer: Viewer): QuestionView {
  if (viewer.kind === 'other') return { ok: false, refused: 'not-in-course' }
  if (viewer.kind === 'learner' && !viewer.enrolled) return { ok: false, refused: 'not-in-course' }
  if (question.removedAt !== undefined) return { ok: true, removed: true }
  const askedBy = viewer.kind === 'teacher' || !question.anonymous ? question.authorId : 'learner'
  return {
    ok: true,
    removed: false,
    lessonId: question.lessonId,
    blockId: question.blockId,
    body: question.body,
    askedBy,
  }
}

/** The author edits for fifteen minutes; after that only a teacher edits, and it is marked. */
export function edit(input: {
  question: Question
  body: string
  at: number
  editor: { kind: 'author' } | { kind: 'teacher' }
}):
  | { ok: true; question: Question }
  | { ok: false; refused: 'too-long' | 'empty' | 'window-closed' } {
  const check = checkQuestion({ body: input.body })
  if (check === 'too-long' || check === 'empty') return { ok: false, refused: check }
  if (input.editor.kind === 'author' && input.at - input.question.at > QUESTION_EDIT_WINDOW_MS) {
    return { ok: false, refused: 'window-closed' }
  }
  return { ok: true, question: { ...input.question, body: input.body, editedAt: input.at } }
}

/** A removed question leaves a line saying the author removed it, and no text. */
export function removeByAuthor(question: Question, at: number): Question {
  return { ...question, body: '', removedAt: at }
}

export const REMOVED_LINE: Record<'en' | 'ar', string> = {
  en: 'This question was removed by its author.',
  ar: 'حُذف هذا السؤال بواسطة كاتبه.',
}

/** Open questions on the same lesson that look alike, offered before posting. */
export function similarOpen(input: {
  body: string
  lessonId: string
  questions: readonly Question[]
}): Question[] {
  const words = new Set(
    input.body
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3),
  )
  if (words.size === 0) return []
  return input.questions
    .filter((q) => q.lessonId === input.lessonId && q.removedAt === undefined)
    .map((q) => {
      const other = new Set(
        q.body
          .toLowerCase()
          .split(/\W+/)
          .filter((w) => w.length > 3),
      )
      let shared = 0
      for (const word of words) if (other.has(word)) shared += 1
      return { q, score: shared / Math.max(words.size, other.size) }
    })
    .filter((row) => row.score >= 0.6)
    .sort((a, b) => b.score - a.score)
    .map((row) => row.q)
}
