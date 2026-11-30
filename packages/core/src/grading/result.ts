/**
 * What a learner sees of a mark and its history (spec LMS-155). The page shows the released mark,
 * the band label, the rubric values, the release date and a correction only when one happened.
 * Nothing here compares a learner with anyone: there is no average, no distribution and no rank.
 */
export interface ResultCriterion {
  criterionId: string
  level: string
  points: number
  note: string | null
}

export interface ResultHistoryEntry {
  previousTotal: number
  newTotal: number
  at: number
  reason: string
}

export interface LearnerResult {
  submissionId: number
  released: boolean
  mark: number | null
  maximum: number
  band: string | null
  criteria: ResultCriterion[]
  overallNote: string | null
  releaseDate: string | null
  history: ResultHistoryEntry[]
  heldReason: string | null
  passState: 'passed' | 'not_yet' | null
}

/** The fields a result page and its file carry. Nothing aggregate is among them. */
export const RESULT_FIELDS = [
  'mark',
  'maximum',
  'band',
  'criteria',
  'overallNote',
  'releaseDate',
  'history',
  'passState',
] as const

export function buildResult(input: {
  submissionId: number
  released: boolean
  mark: number | null
  maximum: number
  band: string | null
  criteria?: ResultCriterion[]
  overallNote?: string | null
  releaseDate?: string | null
  history?: ResultHistoryEntry[]
  heldReason?: string | null
  passThreshold?: number | null
}): LearnerResult {
  const visible = input.released && !input.heldReason && input.mark !== null
  const mark = visible ? input.mark : null
  return {
    submissionId: input.submissionId,
    released: visible,
    mark,
    maximum: input.maximum,
    band: visible ? input.band : null,
    criteria: visible ? (input.criteria ?? []) : [],
    overallNote: visible ? (input.overallNote ?? null) : null,
    releaseDate: visible ? (input.releaseDate ?? null) : null,
    history: visible ? (input.history ?? []) : [],
    heldReason: input.heldReason ?? null,
    passState:
      visible && typeof input.passThreshold === 'number'
        ? mark !== null && mark >= input.passThreshold
          ? 'passed'
          : 'not_yet'
        : null,
  }
}

/** The same fields as the page, written as a small text file a learner can keep. */
export function resultFile(
  result: LearnerResult,
  labels: { mark: string; band: string; date: string },
): string {
  const lines: string[] = []
  lines.push(`${labels.mark}: ${result.mark ?? ''} / ${result.maximum}`)
  if (result.band) lines.push(`${labels.band}: ${result.band}`)
  if (result.releaseDate) lines.push(`${labels.date}: ${result.releaseDate}`)
  for (const criterion of result.criteria) {
    lines.push(`${criterion.criterionId} ${criterion.level} ${criterion.points}`)
    if (criterion.note) lines.push(`  ${criterion.note}`)
  }
  if (result.overallNote) lines.push(result.overallNote)
  for (const entry of result.history) {
    lines.push(`${entry.previousTotal} to ${entry.newTotal}: ${entry.reason}`)
  }
  return lines.join('\n')
}
