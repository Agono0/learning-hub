/**
 * A review rubric (spec 09 COL-1071). One to ten criteria, each with a name and a score from one to
 * four, and an optional comment of up to five hundred characters per criterion. A reviewer must
 * score every criterion before submitting, and the rubric is fixed once the first review lands so
 * later reviewers answer the same questions.
 */
export const MIN_CRITERIA = 1
export const MAX_CRITERIA = 10
export const MIN_SCORE = 1
export const MAX_SCORE = 4
export const MAX_CRITERION_COMMENT = 500

export interface RubricCriterion {
  name: string
  comment?: string
}

export interface RubricScore {
  /** Index of the criterion in the rubric. */
  index: number
  score: number
  comment?: string
}

export type RubricProblem = 'rubric.criteria' | 'rubric.name' | 'rubric.comment'

/** What is wrong with a rubric, or null when it is usable. */
export function rubricProblem(criteria: readonly RubricCriterion[]): RubricProblem | null {
  if (criteria.length < MIN_CRITERIA || criteria.length > MAX_CRITERIA) return 'rubric.criteria'
  for (const criterion of criteria) {
    if (criterion.name.trim().length === 0 || criterion.name.length > 200) return 'rubric.name'
    if ((criterion.comment ?? '').length > MAX_CRITERION_COMMENT) return 'rubric.comment'
  }
  return null
}

/** The rubric may be edited until the first review is submitted. */
export function rubricEditable(firstSubmittedAtMs: number | null): boolean {
  return firstSubmittedAtMs === null
}

/** Every criterion scored, each score in range, no comment over the limit. */
export function rubricComplete(
  criteria: readonly RubricCriterion[],
  scores: readonly RubricScore[],
): boolean {
  if (scores.length !== criteria.length) return false
  const seen = new Set<number>()
  for (const score of scores) {
    if (score.index < 0 || score.index >= criteria.length) return false
    if (seen.has(score.index)) return false
    seen.add(score.index)
    if (!Number.isInteger(score.score) || score.score < MIN_SCORE || score.score > MAX_SCORE)
      return false
    if ((score.comment ?? '').length > MAX_CRITERION_COMMENT) return false
  }
  return true
}

/** The average score, rounded to one decimal, or null when nothing is scored. */
export function averageScore(scores: readonly RubricScore[]): number | null {
  if (scores.length === 0) return null
  const total = scores.reduce((sum, score) => sum + score.score, 0)
  return Math.round((total / scores.length) * 10) / 10
}
