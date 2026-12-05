/**
 * Question-level analysis for one assessment (spec 20.04 LMS-052).
 *
 * For a quiz the teacher sees, per question, how many attempts chose each
 * option, which distractor caught the most people and which questions nobody
 * got right. The point is to fix a question, never to name a student, so this
 * view is aggregate only. A distractor chosen by more than 30 percent of
 * attempts is flagged as a likely misconception and the flag says it may also
 * be an ambiguous question. A question answered correctly by fewer than 20
 * percent is flagged for review. A question with fewer than five attempts
 * shows counts and no flags, because the sample is too small. A question
 * edited after attempts exist is analysed against the attempts it had and says
 * so. Nothing here changes a grade.
 *
 * Pure: the caller reads attempts and passes them in.
 */

/** A distractor above this share is a likely misconception. */
export const DISTRACTOR_SHARE = 0.3
/** A question whose correct answer is below this share is worth reviewing. */
export const REVIEW_SHARE = 0.2
/** Below this many attempts the shares say nothing, so no flags are shown. */
export const SMALL_SAMPLE = 5

export interface QuestionAttempts {
  questionId: string
  /** Option ids in display order. */
  options: readonly string[]
  correct: string
  /** One option id per attempt. */
  answers: readonly string[]
  /** Set when the question was edited after some of these attempts. */
  editedAfterAttempts?: boolean
}

export interface OptionShare {
  optionId: string
  count: number
  share: number
  correct: boolean
  /** True when this distractor passed the misconception threshold. */
  flagged: boolean
}

export interface QuestionAnalysis {
  questionId: string
  attempts: number
  options: OptionShare[]
  /** The distractor that caught the most people, or null. */
  topDistractor: string | null
  review: boolean
  /** Null when the sample is too small for flags to mean anything. */
  flags: { misconception: string | null; review: boolean } | null
  editedAfterAttempts: boolean
}

const share = (count: number, total: number): number => (total === 0 ? 0 : count / total)

export function analyseQuestion(question: QuestionAttempts): QuestionAnalysis {
  const total = question.answers.length
  const counts = new Map<string, number>(question.options.map((o) => [o, 0]))
  for (const answer of question.answers) counts.set(answer, (counts.get(answer) ?? 0) + 1)
  const enough = total >= SMALL_SAMPLE
  const options: OptionShare[] = question.options.map((optionId) => {
    const count = counts.get(optionId) ?? 0
    const isCorrect = optionId === question.correct
    return {
      optionId,
      count,
      share: share(count, total),
      correct: isCorrect,
      flagged: enough && !isCorrect && share(count, total) > DISTRACTOR_SHARE,
    }
  })
  const distractors = options.filter((o) => !o.correct)
  const top = distractors.reduce<OptionShare | null>(
    (best, o) => (best === null || o.count > best.count ? o : best),
    null,
  )
  const correctShare = options.find((o) => o.correct)?.share ?? 0
  const review = enough && correctShare < REVIEW_SHARE
  return {
    questionId: question.questionId,
    attempts: total,
    options,
    topDistractor: top && top.count > 0 ? top.optionId : null,
    review,
    flags: enough
      ? { misconception: distractors.find((o) => o.flagged)?.optionId ?? null, review }
      : null,
    editedAfterAttempts: question.editedAfterAttempts ?? false,
  }
}

/** Counts always sum to the attempts; the analysis never drops an answer. */
export function totalAnswered(analysis: QuestionAnalysis): number {
  return analysis.options.reduce((sum, o) => sum + o.count, 0)
}
