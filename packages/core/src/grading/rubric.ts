/**
 * A rubric and the conversion to a points result (spec LMS-151). Levels carry their own points, so
 * the conversion never invents a value; an unmarked criterion blocks release instead of defaulting.
 */
import { bandFor, type Band, type CourseScale, type RoundingRule } from './scale'
import { roundMark } from './rounding'

export interface RubricLevel {
  id: string
  label: string
  points: number
}

export interface RubricCriterion {
  id: string
  label: string
  levels: RubricLevel[]
}

export type RubricError = 'empty' | 'duplicate' | 'no_levels' | 'negative_points' | 'over_total'

export type RubricCheck =
  { ok: true; total: number } | { ok: false; code: RubricError; detail: string }

/** The highest level of each criterion, added up. This is the rubric total. */
export function rubricTotal(criteria: RubricCriterion[]): number {
  return criteria.reduce((sum, c) => sum + Math.max(0, ...c.levels.map((l) => l.points)), 0)
}

export function checkRubric(criteria: RubricCriterion[], assessmentTotal: number): RubricCheck {
  if (!Array.isArray(criteria) || criteria.length === 0) {
    return { ok: false, code: 'empty', detail: 'a rubric needs at least one criterion' }
  }
  const seen = new Set<string>()
  for (const criterion of criteria) {
    if (seen.has(criterion.id)) return { ok: false, code: 'duplicate', detail: criterion.id }
    seen.add(criterion.id)
    if (!Array.isArray(criterion.levels) || criterion.levels.length === 0) {
      return { ok: false, code: 'no_levels', detail: criterion.label || criterion.id }
    }
    for (const level of criterion.levels) {
      if (!Number.isFinite(level.points) || level.points < 0) {
        return { ok: false, code: 'negative_points', detail: `${criterion.id}/${level.id}` }
      }
    }
  }
  const total = rubricTotal(criteria)
  if (total > assessmentTotal) {
    return {
      ok: false,
      code: 'over_total',
      detail: `criteria sum to ${total} of a total of ${assessmentTotal}`,
    }
  }
  return { ok: true, total }
}

export interface RubricPick {
  criterionId: string
  levelId: string
}

export interface RubricMark {
  total: number
  picks: { criterionId: string; levelId: string; points: number }[]
  missing: string[]
  arithmetic: string
}

/** Mark a rubric. A criterion with no level chosen is reported as missing and blocks release. */
export function markRubric(
  criteria: RubricCriterion[],
  picks: RubricPick[],
): { ok: true; mark: RubricMark } | { ok: false; code: 'unknown_level'; detail: string } {
  const rows: RubricMark['picks'] = []
  const missing: string[] = []
  for (const criterion of criteria) {
    const pick = picks.find((p) => p.criterionId === criterion.id)
    if (!pick) {
      missing.push(criterion.id)
      continue
    }
    const level = criterion.levels.find((l) => l.id === pick.levelId)
    if (!level)
      return { ok: false, code: 'unknown_level', detail: `${criterion.id}/${pick.levelId}` }
    rows.push({ criterionId: criterion.id, levelId: level.id, points: level.points })
  }
  const total = rows.reduce((sum, r) => sum + r.points, 0)
  const arithmetic = rows.length
    ? `${rows.map((r) => `${r.criterionId} ${r.levelId} ${r.points}`).join(' + ')} = ${total}`
    : `0 = 0`
  return { ok: true, mark: { total, picks: rows, missing, arithmetic } }
}

export interface Conversion {
  total: number
  maximum: number
  percent: number
  band: Band | null
  sentence: string
}

/** The rubric total turned into a percentage band, stated as two numbers and one sentence. */
export function convertToBand(
  total: number,
  maximum: number,
  scale: CourseScale,
  rule: RoundingRule = scale.rounding,
): Conversion | null {
  if (!Number.isFinite(total) || !Number.isFinite(maximum) || maximum <= 0) return null
  const percent = roundMark((total / maximum) * 100, rule)
  const band = bandFor(percent, scale)
  const sentence = band
    ? `${total} of ${maximum} is ${percent} percent, which falls in ${band.label}.`
    : `${total} of ${maximum} is ${percent} percent.`
  return { total, maximum, percent, band, sentence }
}
