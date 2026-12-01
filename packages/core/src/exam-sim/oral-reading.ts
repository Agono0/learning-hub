/**
 * ARE-052: oral reading grading. The rubric rows are shown before recording, the learner self-scores
 * or a teacher scores a shared attempt, and the question score is the mean of the rows under the
 * profile's rule. No automatic speech scoring in v1 (ARE-052 rule 2), and audio stays on the device
 * unless shared (ARE-014).
 */
export interface RubricRow {
  id: string
  /** Bilingual label; the Arabic side is the one a learner reads in an Arabic sitting. */
  labelEn: string
  labelAr: string
  maxScore: number
}

export interface RubricScore {
  rowId: string
  score: number
}

/** Rule 2: stated as a value so a caller cannot quietly add speech scoring later. */
export function speechScoring(): { available: false; reason: 'scope_cut_v1' } {
  return { available: false, reason: 'scope_cut_v1' }
}

/** Rule 3: one score per row, inside the row's own ceiling. */
export function validateRubricScores(
  rows: readonly RubricRow[],
  scores: readonly RubricScore[],
):
  | { ok: true }
  | { ok: false; reason: 'missing_row' | 'unknown_row' | 'out_of_range'; rowId: string } {
  const byId = new Map(rows.map((r) => [r.id, r]))
  for (const s of scores) {
    const row = byId.get(s.rowId)
    if (!row) return { ok: false, reason: 'unknown_row', rowId: s.rowId }
    if (!Number.isFinite(s.score) || s.score < 0 || s.score > row.maxScore) {
      return { ok: false, reason: 'out_of_range', rowId: s.rowId }
    }
  }
  const scored = new Set(scores.map((s) => s.rowId))
  const missing = rows.find((r) => !scored.has(r.id))
  if (missing) return { ok: false, reason: 'missing_row', rowId: missing.id }
  return { ok: true }
}

/** Rule 3: the question score is the mean of the row fractions, rounded once. */
export function questionScoreFromRubric(
  rows: readonly RubricRow[],
  scores: readonly RubricScore[],
): { fraction: number; points: number; totalPoints: number } {
  const check = validateRubricScores(rows, scores)
  if (!check.ok) throw new Error(`${check.reason}: ${check.rowId}`)
  const totalPoints = rows.reduce((sum, r) => sum + r.maxScore, 0)
  const byId = new Map(scores.map((s) => [s.rowId, s.score]))
  const earned = rows.reduce((sum, r) => sum + (byId.get(r.id) ?? 0), 0)
  if (totalPoints === 0) return { fraction: 0, points: 0, totalPoints: 0 }
  const fraction = Math.round((earned / totalPoints) * 1000) / 1000
  return { fraction, points: earned, totalPoints }
}

/** Rule 1: a shared attempt is teacher-scored, a private one is self-scored. */
export function rubricScorer(shared: boolean): { scorer: 'learner' | 'teacher' } {
  return { scorer: shared ? 'teacher' : 'learner' }
}
