/**
 * The mock exam on the shared exercise renderer.
 *
 * The lesson player, the final exam and deck review paint their questions with `ExerciseInput`.
 * The mock used to have its own renderer: a text box where a learner typed the letter of an option.
 * That is the one surviving renderer now (`src/ui/exercises`); this file only adapts the mock's
 * question to it and its answer back to what the server already grades.
 *
 * The POST is unchanged: `{ action: 'submit', answers: [{ cardId, answer: string }] }`, graded on
 * the server by `gradeMockAnswer`. A choice goes as the letter of the ORIGINAL option (a, b, c),
 * so the renderer is free to shuffle what it shows. Nothing here holds a key.
 */
import type { PublicMockQuestion } from '@learning-hub/core/curriculum'
import type { Exercise } from '@learning-hub/core/practice'
import type { AnswerValue } from '@/ui/exercises'

/** A mock question as a renderer exercise: choices when it has options, a typed answer when not. */
export function mockQuestionExercise(q: PublicMockQuestion): Exercise {
  const id = `mock:${q.cardId}`
  // The public question carries no key, so the exercise has none either. The renderer never reads
  // a key (the server grades), and the cast is the same one the final exam makes for its payload.
  if (q.options && q.options.length > 0) {
    return { id, type: 'mcq', prompt: q.prompt, options: q.options } as unknown as Exercise
  }
  return { id, type: 'typein', prompt: q.prompt } as unknown as Exercise
}

/** What the renderer emitted, as the `answer` string the mock endpoint grades. */
export function mockAnswerString(q: PublicMockQuestion, value: AnswerValue | undefined): string {
  if (!value) return ''
  const v = value as { choice?: unknown; text?: unknown }
  if (q.options && typeof v.choice === 'number') return String.fromCharCode(97 + v.choice)
  if (typeof v.text === 'string') return v.text
  return ''
}

/**
 * The result screen's per-question rows (#3421).
 *
 * The verdicts come from the server, keyed by card; the prompts come from the paper the page still
 * holds. A question the server did not grade - a suspended card, a card edited away - has no row, so
 * the list can never disagree with the score above it.
 */
export function mockBreakdownRows(
  questions: PublicMockQuestion[],
  graded: { cardId: number; correct: boolean }[],
): { cardId: number; prompt: string; correct: boolean }[] {
  const byCard = new Map(graded.map((g) => [g.cardId, g.correct]))
  return questions
    .filter((q) => byCard.has(q.cardId))
    .map((q) => ({ cardId: q.cardId, prompt: q.prompt, correct: byCard.get(q.cardId) === true }))
}
