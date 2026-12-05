/**
 * What a learner may see of a question before answering it.
 *
 * The graded answer, the model answer and the worked explanation are all removed here. Grading
 * reads the stored row again on the submit path, so nothing the client holds decides a score, and
 * the explanation travels back with the graded result instead of riding along with the question.
 *
 * Two routes project through this: the course exam (`courses/[id]/exam`) and the lesson
 * (`lessons/[id]`), which used to return the stored row with its answers intact.
 */
import type { Exercise } from '@learning-hub/core/practice'

const ANSWER_KEYS = ['answer', 'answers', 'solution', 'modelAnswer', 'why', 'explanation'] as const

export function publicExercise(exercise: Exercise): Exercise {
  const copy = { ...(exercise as unknown as Record<string, unknown>) }
  for (const key of ANSWER_KEYS) delete copy[key]
  return copy as unknown as Exercise
}
