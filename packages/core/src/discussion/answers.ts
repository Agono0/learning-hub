/**
 * Answers, the accepted answer and what counts (spec 20.09 LMS-101).
 *
 * Anyone in the course may answer, up to two thousand characters. The asker may
 * accept one answer and a teacher may accept or change it, and there is exactly
 * one accepted answer per question: accepting another moves the mark. Accepting
 * changes no score, streak, badge or league figure. Answers are ordered by the
 * accepted one first, then a teacher's answer, then time, and never by a vote
 * count, because there are no votes. A teacher label comes from the server's
 * role, never from the client. An answer can be edited for fifteen minutes and
 * afterwards only by a teacher, with the edit marked. A question still without
 * an answer after seven days is shown to teachers as unanswered.
 *
 * Pure: the caller stores answers.
 */

export const ANSWER_MAX = 2000
export const ANSWER_EDIT_WINDOW_MS = 15 * 60 * 1000
export const UNANSWERED_AFTER_MS = 7 * 24 * 60 * 60 * 1000

export interface Answer {
  id: string
  questionId: string
  authorId: string
  body: string
  /** Set by the server from the author's role at the course. */
  teacher: boolean
  accepted: boolean
  at: number
  editedAt?: number
}

export type AnswerRefusal = 'too-long' | 'empty'

export function checkAnswer(body: string): AnswerRefusal | null {
  if (body.trim() === '') return 'empty'
  if (body.length > ANSWER_MAX) return 'too-long'
  return null
}

export function answer(input: {
  id: string
  questionId: string
  authorId: string
  body: string
  teacher: boolean
  at: number
}): { ok: true; answer: Answer } | { ok: false; refused: AnswerRefusal } {
  const check = checkAnswer(input.body)
  if (check) return { ok: false, refused: check }
  return {
    ok: true,
    answer: {
      id: input.id,
      questionId: input.questionId,
      authorId: input.authorId,
      body: input.body,
      teacher: input.teacher,
      accepted: false,
      at: input.at,
    },
  }
}

/** Accepting one answer moves the mark, so a question never holds two. */
export function accept(input: {
  answers: readonly Answer[]
  answerId: string
  by: { kind: 'asker' } | { kind: 'teacher' }
}):
  | { ok: true; answers: Answer[]; scoreChanged: false }
  | { ok: false; refused: 'no-power' | 'not-found' } {
  if (!input.answers.some((a) => a.id === input.answerId))
    return { ok: false, refused: 'not-found' }
  return {
    ok: true,
    answers: input.answers.map((a) => ({ ...a, accepted: a.id === input.answerId })),
    scoreChanged: false,
  }
}

/** Removing the accepted answer leaves the question unanswered again. */
export function unaccept(answers: readonly Answer[], answerId: string): Answer[] {
  return answers.map((a) => (a.id === answerId ? { ...a, accepted: false } : a))
}

/** Accepted first, then a teacher's answer, then time; never by votes. */
export function orderAnswers(answers: readonly Answer[]): Answer[] {
  return [...answers].sort((a, b) => {
    if (a.accepted !== b.accepted) return a.accepted ? -1 : 1
    if (a.teacher !== b.teacher) return a.teacher ? -1 : 1
    return a.at - b.at
  })
}

/** An answer is edited by its author for fifteen minutes, after that only by a teacher. */
export function editAnswer(input: {
  answer: Answer
  body: string
  at: number
  editor: { kind: 'author' } | { kind: 'teacher' }
}): { ok: true; answer: Answer } | { ok: false; refused: 'too-long' | 'empty' | 'window-closed' } {
  const check = checkAnswer(input.body)
  if (check) return { ok: false, refused: check }
  if (input.editor.kind === 'author' && input.at - input.answer.at > ANSWER_EDIT_WINDOW_MS) {
    return { ok: false, refused: 'window-closed' }
  }
  return { ok: true, answer: { ...input.answer, body: input.body, editedAt: input.at } }
}

/** A question with no answer after seven days goes on the teacher's list. */
export function unanswered(input: {
  questionAt: number
  answers: readonly Answer[]
  now: number
}): boolean {
  if (input.answers.length > 0) return false
  return input.now - input.questionAt >= UNANSWERED_AFTER_MS
}
