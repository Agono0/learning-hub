/**
 * Oral and practical rubric grading (spec 24/15 ARE-177, 24/68 ARE-516 to ARE-518).
 *
 * A rubric is criteria, each with weighted levels. A person reads or hears the
 * answer and picks one level per criterion; the mark is the weighted sum, and
 * the total maps onto the exam's own grading model as a fraction of the rubric
 * maximum. Nothing here is automatic: the module does arithmetic on choices a
 * person made, which is the whole difference between a rubric mark and a key.
 *
 * Two rules the data shape enforces:
 *
 * - A rubric is snapshotted with the mark (`snapshotRubric`). Editing the rubric
 *   afterwards never changes a mark that was already given (ARE-177 rule 4): the
 *   stored criteria are what the mark was made against, so a regrade is an
 *   explicit act rather than a side effect of an edit.
 * - A criterion with no level chosen is `missing`, and a mark with anything
 *   missing is not complete: it never publishes as a zero (ARE-177 rule 1).
 *
 * The calibration rule (ARE-518) is the spread of marks different graders gave
 * the same answer: the widest disagreement first, so a calibration session has
 * something to talk about. It never ranks graders.
 *
 * Pure: no clock, no IO, no storage.
 */
import type { ExamProfileConfig } from './types'

/** One level of one criterion: a plain label and the fraction of the criterion it earns. */
export interface OralRubricLevel {
  id: string
  labelEn: string
  labelAr: string
  /** 0 to 1 of this criterion's weight. */
  fraction: number
}

/** One criterion: a label, a weight, and its levels. */
export interface OralRubricCriterion {
  id: string
  labelEn: string
  labelAr: string
  /** Relative weight; normalized across the rubric, so weights need not sum to 1. */
  weight: number
  levels: readonly OralRubricLevel[]
}

/** A rubric as the profile carries it. */
export interface OralRubric {
  id: string
  titleEn: string
  titleAr: string
  criteria: readonly OralRubricCriterion[]
}

/**
 * The rubric a sitting offers when the teacher has not written one (ARE-177).
 *
 * Four criteria a spoken answer can be judged on, each with four levels and a
 * weight, so the arithmetic is real from the first use. It is a starting point
 * and not a standard: the labels are data, a teacher's own rubric replaces it
 * through the same API, and the mark always stores the rubric it was made
 * against.
 */
export const DEFAULT_ORAL_RUBRIC: OralRubric = {
  id: 'oral-default',
  titleEn: 'Spoken answer',
  titleAr: 'إجابة شفهية',
  criteria: [
    {
      id: 'accuracy',
      labelEn: 'Accuracy of the content',
      labelAr: 'دقة المحتوى',
      weight: 2,
      levels: [
        { id: 'strong', labelEn: 'Correct throughout', labelAr: 'صحيح بالكامل', fraction: 1 },
        { id: 'mostly', labelEn: 'One clear error', labelAr: 'خطأ واضح واحد', fraction: 0.7 },
        { id: 'partial', labelEn: 'Partly correct', labelAr: 'صحيح جزئياً', fraction: 0.4 },
        { id: 'missing', labelEn: 'Not correct', labelAr: 'غير صحيح', fraction: 0 },
      ],
    },
    {
      id: 'completeness',
      labelEn: 'Completeness',
      labelAr: 'الشمول',
      weight: 1.5,
      levels: [
        { id: 'strong', labelEn: 'Covers every point', labelAr: 'يغطي كل النقاط', fraction: 1 },
        { id: 'mostly', labelEn: 'Misses one point', labelAr: 'يفتقد نقطة واحدة', fraction: 0.7 },
        { id: 'partial', labelEn: 'Misses several', labelAr: 'يفتقد عدة نقاط', fraction: 0.4 },
        { id: 'missing', labelEn: 'Barely addresses it', labelAr: 'لا يعالجه', fraction: 0 },
      ],
    },
    {
      id: 'clarity',
      labelEn: 'Clarity and order',
      labelAr: 'الوضوح والترتيب',
      weight: 1,
      levels: [
        { id: 'strong', labelEn: 'Easy to follow', labelAr: 'يسهل متابعته', fraction: 1 },
        { id: 'mostly', labelEn: 'Mostly clear', labelAr: 'واضح غالباً', fraction: 0.7 },
        { id: 'partial', labelEn: 'Hard to follow', labelAr: 'يصعب متابعته', fraction: 0.4 },
        { id: 'missing', labelEn: 'No order', labelAr: 'بلا ترتيب', fraction: 0 },
      ],
    },
    {
      id: 'fluency',
      labelEn: 'Delivery',
      labelAr: 'الأداء',
      weight: 0.5,
      levels: [
        { id: 'strong', labelEn: 'Steady and audible', labelAr: 'ثابت ومسموع', fraction: 1 },
        { id: 'mostly', labelEn: 'Some hesitation', labelAr: 'بعض التردد', fraction: 0.7 },
        { id: 'partial', labelEn: 'Frequent stops', labelAr: 'توقفات متكررة', fraction: 0.4 },
        { id: 'missing', labelEn: 'Inaudible', labelAr: 'غير مسموع', fraction: 0 },
      ],
    },
  ],
}

export type OralRubricError =
  | 'empty'
  | 'duplicate'
  | 'no_levels'
  | 'weight_invalid'
  | 'weights_zero'
  | 'fraction_invalid'
  | 'level_duplicate'

export type OralRubricCheck =
  { ok: true; maximum: number } | { ok: false; code: OralRubricError; detail: string }

/** The weight of each criterion after normalizing, so a rubric's weights may be any positive numbers. */
export function normalisedWeights(
  rubric: OralRubric,
): Array<{ criterionId: string; weight: number }> {
  const total = rubric.criteria.reduce(
    (sum, criterion) =>
      sum + (Number.isFinite(criterion.weight) ? Math.max(0, criterion.weight) : 0),
    0,
  )
  return rubric.criteria.map((criterion) => ({
    criterionId: criterion.id,
    weight: total > 0 ? Math.max(0, criterion.weight) / total : 0,
  }))
}

/**
 * The highest mark this rubric can give: each criterion's normalized weight
 * times its best level. A rubric whose top level is 0.8 of a criterion has a
 * maximum below 1, which is why the maximum is computed and never assumed.
 */
export function rubricMaximum(rubric: OralRubric): number {
  const weights = new Map(normalisedWeights(rubric).map((row) => [row.criterionId, row.weight]))
  return rubric.criteria.reduce((sum, criterion) => {
    const best = criterion.levels.reduce((max, level) => Math.max(max, level.fraction), 0)
    return sum + (weights.get(criterion.id) ?? 0) * best
  }, 0)
}

/** Every way a rubric can be unusable, named. */
export function checkOralRubric(rubric: OralRubric): OralRubricCheck {
  if (!rubric || !Array.isArray(rubric.criteria) || rubric.criteria.length === 0) {
    return { ok: false, code: 'empty', detail: 'a rubric needs at least one criterion' }
  }
  const seen = new Set<string>()
  for (const criterion of rubric.criteria) {
    if (seen.has(criterion.id)) return { ok: false, code: 'duplicate', detail: criterion.id }
    seen.add(criterion.id)
    if (!Number.isFinite(criterion.weight) || criterion.weight < 0) {
      return { ok: false, code: 'weight_invalid', detail: criterion.id }
    }
    if (!Array.isArray(criterion.levels) || criterion.levels.length === 0) {
      return { ok: false, code: 'no_levels', detail: criterion.id }
    }
    const levels = new Set<string>()
    for (const level of criterion.levels) {
      if (levels.has(level.id)) {
        return { ok: false, code: 'level_duplicate', detail: `${criterion.id}/${level.id}` }
      }
      levels.add(level.id)
      if (!Number.isFinite(level.fraction) || level.fraction < 0 || level.fraction > 1) {
        return { ok: false, code: 'fraction_invalid', detail: `${criterion.id}/${level.id}` }
      }
    }
  }
  const maximum = rubricMaximum(rubric)
  if (!(maximum > 0))
    return { ok: false, code: 'weights_zero', detail: 'the rubric can give no marks' }
  return { ok: true, maximum }
}

/** One level a grader picked, with the comment they left on that criterion. */
export interface OralRubricPick {
  criterionId: string
  levelId: string
  /** The grader's own words on this criterion; empty when they left none (ARE-177 rule 2). */
  comment?: string
}

export interface OralRubricMarkRow {
  criterionId: string
  levelId: string
  /** The level's own fraction, as the rubric gave it. */
  fraction: number
  /** The criterion's normalized weight. */
  weight: number
  /** fraction × weight, the share of the rubric maximum this criterion earned. */
  points: number
  comment: string
}

export interface OralRubricMark {
  /** 0 to `maximum`, the weighted total. */
  total: number
  maximum: number
  /** total / maximum, 0 to 1; null when the rubric can give no marks. */
  fraction: number | null
  picks: OralRubricMarkRow[]
  /** Criteria with no level chosen. A mark with any missing is not complete. */
  missing: string[]
  /** The arithmetic in one line, so a learner can read how the total was made. */
  arithmetic: string
}

export type OralMarkResult =
  | { ok: true; mark: OralRubricMark }
  | { ok: false; code: 'unknown_level' | 'unknown_criterion'; detail: string }

/**
 * Mark a rubric with a person's choices. A criterion with no pick is reported
 * as missing rather than defaulted to its lowest level: an unmarked criterion
 * is a grade that has not happened yet, not a zero.
 */
export function markOralRubric(
  rubric: OralRubric,
  picks: readonly OralRubricPick[],
): OralMarkResult {
  const weights = new Map(normalisedWeights(rubric).map((row) => [row.criterionId, row.weight]))
  const rows: OralRubricMarkRow[] = []
  const missing: string[] = []
  for (const pick of picks) {
    if (!rubric.criteria.some((criterion) => criterion.id === pick.criterionId)) {
      return { ok: false, code: 'unknown_criterion', detail: pick.criterionId }
    }
  }
  for (const criterion of rubric.criteria) {
    const pick = picks.find((row) => row.criterionId === criterion.id)
    if (!pick) {
      missing.push(criterion.id)
      continue
    }
    const level = criterion.levels.find((row) => row.id === pick.levelId)
    if (!level)
      return { ok: false, code: 'unknown_level', detail: `${criterion.id}/${pick.levelId}` }
    const weight = weights.get(criterion.id) ?? 0
    rows.push({
      criterionId: criterion.id,
      levelId: level.id,
      fraction: level.fraction,
      weight,
      points: level.fraction * weight,
      comment: (pick.comment ?? '').trim(),
    })
  }
  const maximum = rubricMaximum(rubric)
  const total = rows.reduce((sum, row) => sum + row.points, 0)
  const arithmetic = rows.length
    ? `${rows
        .map((row) => `${row.criterionId} ${row.levelId} ${round(row.points)}`)
        .join(' + ')} = ${round(total)} of ${round(maximum)}`
    : `0 of ${round(maximum)}`
  return {
    ok: true,
    mark: {
      total,
      maximum,
      fraction: maximum > 0 ? total / maximum : null,
      picks: rows,
      missing,
      arithmetic,
    },
  }
}

/** A mark counts only when every criterion was chosen. */
export function isMarkComplete(mark: OralRubricMark): boolean {
  return mark.missing.length === 0 && mark.fraction !== null
}

/**
 * The mark against the exam's own grading model (ARE-177 rule 1): the fraction,
 * the percentage a learner reads, and whether it clears the profile's pass rule.
 * Null pass fraction means the paper has no pass rule, so the verdict is null
 * rather than a guess.
 */
export function oralVerdict(
  mark: OralRubricMark,
  config?: Pick<ExamProfileConfig, 'scoring'> | null,
): { percent: number; passes: boolean | null } {
  const percent = mark.fraction === null ? 0 : Math.round(mark.fraction * 1000) / 10
  const passFraction = config?.scoring.passFraction ?? null
  return {
    percent,
    passes: passFraction === null || mark.fraction === null ? null : mark.fraction >= passFraction,
  }
}

/**
 * The rubric as it stood when a mark was given, kept with the mark so a later
 * edit cannot silently regrade anything (ARE-177 rule 4).
 */
export function snapshotRubric(rubric: OralRubric): OralRubric {
  return {
    id: rubric.id,
    titleEn: rubric.titleEn,
    titleAr: rubric.titleAr,
    criteria: rubric.criteria.map((criterion) => ({
      id: criterion.id,
      labelEn: criterion.labelEn,
      labelAr: criterion.labelAr,
      weight: criterion.weight,
      levels: criterion.levels.map((level) => ({ ...level })),
    })),
  }
}

/** One grader's mark on one answer, for a calibration round. */
export interface CalibrationMark {
  grader: string
  picks: readonly OralRubricPick[]
}

export interface CalibrationCriterionSpread {
  criterionId: string
  /** The fractions each grader chose, named by grader. */
  picks: Array<{ grader: string; levelId: string; fraction: number }>
  /** Highest minus lowest fraction: 0 when everyone agreed. */
  spread: number
}

export interface CalibrationSpread {
  /** Criteria with the widest disagreement first (ARE-518 rule 2). */
  criteria: CalibrationCriterionSpread[]
  /** Each grader's total fraction, in the order given. */
  marks: Array<{ grader: string; fraction: number | null }>
  /** Highest minus lowest grader total: the round's headline number. */
  spread: number
  /** The criterion with the widest spread, or null when everyone agreed. */
  widest: string | null
}

/**
 * The spread of marks across graders on the same answer (ARE-518). It reports
 * disagreement and nothing else: no average that reads as a verdict, no order
 * that ranks people.
 */
export function calibrationSpread(
  rubric: OralRubric,
  marks: readonly CalibrationMark[],
): CalibrationSpread | null {
  if (marks.length === 0) return null
  const perGrader = marks.map((entry) => {
    const result = markOralRubric(rubric, entry.picks)
    return { grader: entry.grader, mark: result.ok ? result.mark : null }
  })
  const criteria: CalibrationCriterionSpread[] = rubric.criteria.map((criterion) => {
    const picks = perGrader
      .map((entry) => {
        const row = entry.mark?.picks.find((pick) => pick.criterionId === criterion.id)
        return row ? { grader: entry.grader, levelId: row.levelId, fraction: row.fraction } : null
      })
      .filter((row): row is { grader: string; levelId: string; fraction: number } => row !== null)
    const spread =
      picks.length === 0
        ? 0
        : picks.reduce((max, row) => Math.max(max, row.fraction), 0) -
          picks.reduce((min, row) => Math.min(min, row.fraction), 1)
    return { criterionId: criterion.id, picks, spread }
  })
  criteria.sort((a, b) => b.spread - a.spread)
  const totals = perGrader
    .map((entry) => ({ grader: entry.grader, fraction: entry.mark?.fraction ?? null }))
    .filter((row): row is { grader: string; fraction: number } => row.fraction !== null)
  const spread =
    totals.length === 0
      ? 0
      : totals.reduce((max, row) => Math.max(max, row.fraction), 0) -
        totals.reduce((min, row) => Math.min(min, row.fraction), 1)
  return {
    criteria,
    marks: perGrader.map((entry) => ({
      grader: entry.grader,
      fraction: entry.mark?.fraction ?? null,
    })),
    spread,
    widest: criteria[0] && criteria[0].spread > 0 ? criteria[0].criterionId : null,
  }
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000
}
