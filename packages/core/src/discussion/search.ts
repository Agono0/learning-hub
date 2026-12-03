/**
 * Finding an answer that already exists (spec 20.09 LMS-102).
 *
 * Search covers question and answer text inside one course and never across
 * courses, so the same question is not asked five times. A result shows the
 * lesson, the question, whether it has an accepted answer and the first two
 * hundred characters of that answer. Removed items never appear, and an
 * anonymous question shows as asked by a learner with no name. Results rank by
 * text match and then by whether an answer was accepted, never by author. An
 * empty result offers the ask action with the query filled in. A course with
 * fewer than ten questions shows the list instead of a search box, because
 * search is noise at that size, and the screen says a brand new answer may not
 * appear yet.
 *
 * Pure: the caller passes questions and answers in.
 */

export const PREVIEW = 200
export const SMALL_COURSE = 10

export interface SearchQuestion {
  id: string
  courseId: string
  lessonId: string
  body: string
  anonymous: boolean
  authorId: string
  removedAt?: number
}

export interface SearchAnswer {
  id: string
  questionId: string
  body: string
  accepted: boolean
  removedAt?: number
}

export interface SearchHit {
  questionId: string
  lessonId: string
  question: string
  askedBy: 'learner' | string
  acceptedPreview: string | null
}

/** Search stays inside one course, and removed items are gone at once. */
export function search(input: {
  query: string
  courseId: string
  questions: readonly SearchQuestion[]
  answers: readonly SearchAnswer[]
}): SearchHit[] {
  const terms = input.query
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 1)
  const accepted = new Map<string, SearchAnswer>()
  for (const a of input.answers) {
    if (a.accepted && a.removedAt === undefined) accepted.set(a.questionId, a)
  }
  const liveAnswers = input.answers.filter((a) => a.removedAt === undefined)
  const scored: { hit: SearchHit; score: number; accepted: boolean }[] = []
  for (const question of input.questions) {
    if (question.courseId !== input.courseId || question.removedAt !== undefined) continue
    const ownText = question.body.toLowerCase()
    const answerText = liveAnswers
      .filter((a) => a.questionId === question.id)
      .map((a) => a.body.toLowerCase())
      .join(' ')
    let score = 0
    for (const term of terms) {
      if (ownText.includes(term)) score += 2
      else if (answerText.includes(term)) score += 1
    }
    if (terms.length > 0 && score === 0) continue
    const top = accepted.get(question.id)
    scored.push({
      hit: {
        questionId: question.id,
        lessonId: question.lessonId,
        question: question.body,
        askedBy: question.anonymous ? 'learner' : question.authorId,
        acceptedPreview: top ? top.body.slice(0, PREVIEW) : null,
      },
      score,
      accepted: Boolean(top),
    })
  }
  return scored
    .sort((a, b) => b.score - a.score || Number(b.accepted) - Number(a.accepted))
    .map((row) => row.hit)
}

/** A course with fewer than ten questions shows the list instead of a search box. */
export function showsSearch(questionCount: number): boolean {
  return questionCount >= SMALL_COURSE
}

/** The screen says plainly that a brand new answer may not appear yet. */
export const INDEX_DELAY_LINE: Record<'en' | 'ar', string> = {
  en: 'A very new answer can take up to a minute to appear here.',
  ar: 'قد يستغرق ظهور إجابة جديدة هنا حتى دقيقة.',
}

/** An empty result offers the ask action with the query as the question. */
export function emptyResultAction(query: string): { kind: 'ask'; body: string } {
  return { kind: 'ask', body: query }
}
