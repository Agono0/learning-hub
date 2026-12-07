/**
 * Profile validation (spec 24/01 ARE-001 to ARE-006). Pure and total: every
 * rule that can reject a profile returns a named violation with the path that
 * failed, so the editor can point at the exact row instead of showing a
 * generic error.
 *
 * Two layers run at the boundary: zod rejects a malformed body (wrong types),
 * then this module rejects a well-typed but invalid paper (no sections, clocks
 * that do not add up, bands with gaps). A profile that fails here is never
 * saved.
 *
 * Message keys live in the L8 lane catalog (`exam.error.*`); each
 * violation carries the key and the params it needs, so no English sentence is
 * hardcoded in core or in the UI.
 */
import {
  MAX_RETAKE_HOURS,
  MAX_RETAKES_PER_DAY,
  MIN_RETAKE_HOURS,
  MIN_RETAKES_PER_DAY,
  retakePolicyProblem,
} from './retake'
import type {
  ExamBand,
  ExamProfileConfig,
  ExamProfileDraft,
  ExamSection,
  SectionCount,
} from './types'

/** Stable violation codes. Tests and the UI switch on these, never on text. */
export type ExamProfileViolationCode =
  | 'name_missing'
  | 'no_sections'
  | 'section_id_missing'
  | 'section_id_duplicate'
  | 'section_name_missing'
  | 'section_count_invalid'
  | 'section_count_range_invalid'
  | 'section_mix_empty'
  | 'section_mix_weight_invalid'
  | 'section_minutes_invalid'
  | 'section_minutes_over_total'
  | 'timing_total_invalid'
  | 'section_minutes_not_total'
  | 'points_invalid'
  | 'negative_invalid'
  | 'weight_section_unknown'
  | 'weights_not_normalized'
  | 'pass_fraction_invalid'
  | 'band_bounds_invalid'
  | 'band_name_missing'
  | 'band_overlap'
  | 'band_gap'
  | 'retake_hours_invalid'
  | 'retake_per_day_invalid'

export interface ExamProfileViolation {
  /** Dotted path into the draft, e.g. `config.sections[1].count`. */
  path: string
  code: ExamProfileViolationCode
  /** Catalog key for the message (`exam.profile.error.<code>` by default). */
  messageKey: string
  params?: Record<string, string | number>
}

/** Bounds from ARE-003 rule 1: whole minutes, 5 to 600. */
export const MIN_TOTAL_MINUTES = 5
export const MAX_TOTAL_MINUTES = 600

/** Weights must sum to 1 within this tolerance (float input from a form). */
const WEIGHT_TOLERANCE = 0.001

/**
 * The bounds the refusals name. The check and the sentence read the same numbers, so a sentence
 * cannot claim a bound the validator does not apply (#3946).
 */
const FRACTION_MIN = 0
const FRACTION_MAX = 1
const SECTION_WEIGHT_TARGET = 1

const key = (code: ExamProfileViolationCode) => `exam.error.${code}`

const violation = (
  path: string,
  code: ExamProfileViolationCode,
  params?: Record<string, string | number>,
): ExamProfileViolation => ({ path, code, messageKey: key(code), params })

const isBlank = (s: string | null | undefined): boolean => (s ?? '').trim() === ''

const isPositiveInt = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1

const isFiniteNumber = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)

/** Lower and upper bound of a section count, whichever shape it has. */
export function sectionCountBounds(count: SectionCount): { min: number; max: number } {
  return typeof count === 'number' ? { min: count, max: count } : { min: count.min, max: count.max }
}

function validateCount(section: ExamSection, path: string): ExamProfileViolation[] {
  if (typeof section.count === 'number') {
    return isPositiveInt(section.count) ? [] : [violation(path, 'section_count_invalid')]
  }
  const { min, max } = section.count
  if (!isPositiveInt(min) || !isPositiveInt(max)) {
    return [violation(path, 'section_count_invalid')]
  }
  return min <= max ? [] : [violation(path, 'section_count_range_invalid', { min, max })]
}

function validateSection(
  section: ExamSection,
  index: number,
  totalMinutes: number,
): ExamProfileViolation[] {
  const path = `config.sections[${index}]`
  const out: ExamProfileViolation[] = []
  if (isBlank(section.id)) out.push(violation(`${path}.id`, 'section_id_missing'))
  if (isBlank(section.nameEn) || isBlank(section.nameAr)) {
    out.push(violation(`${path}.name`, 'section_name_missing'))
  }
  out.push(...validateCount(section, `${path}.count`))

  const usable = section.mix.filter((m) => isFiniteNumber(m.weight) && m.weight > 0)
  if (section.mix.some((m) => !isFiniteNumber(m.weight) || m.weight < 0)) {
    out.push(violation(`${path}.mix`, 'section_mix_weight_invalid'))
  }
  if (usable.length === 0) out.push(violation(`${path}.mix`, 'section_mix_empty'))
  if (section.mix.some((m) => isBlank(m.type))) {
    out.push(violation(`${path}.mix`, 'section_mix_weight_invalid'))
  }

  if (section.minutes !== null) {
    if (!isPositiveInt(section.minutes)) {
      out.push(violation(`${path}.minutes`, 'section_minutes_invalid'))
    } else if (Number.isInteger(totalMinutes) && section.minutes > totalMinutes) {
      out.push(violation(`${path}.minutes`, 'section_minutes_over_total', { total: totalMinutes }))
    }
  }
  return out
}

function validateBands(bands: readonly ExamBand[]): ExamProfileViolation[] {
  if (bands.length === 0) return []
  const out: ExamProfileViolation[] = []
  bands.forEach((band, i) => {
    const path = `config.scoring.bands[${i}]`
    if (isBlank(band.nameEn) || isBlank(band.nameAr)) {
      out.push(violation(`${path}.name`, 'band_name_missing'))
    }
    if (
      !isFiniteNumber(band.from) ||
      !isFiniteNumber(band.to) ||
      band.from < FRACTION_MIN ||
      band.to > FRACTION_MAX ||
      band.to <= band.from
    ) {
      out.push(violation(path, 'band_bounds_invalid', { min: FRACTION_MIN, max: FRACTION_MAX }))
    }
  })
  if (out.length > 0) return out

  // Ordered, contiguous and covering 0 to 1: a score can never be unclassifiable.
  const sorted = [...bands].sort((a, b) => a.from - b.from)
  if (sorted[0].from > 0) out.push(violation('config.scoring.bands', 'band_gap', { from: 0 }))
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]
    const cur = sorted[i]
    if (cur.from < prev.to) {
      out.push(violation('config.scoring.bands', 'band_overlap', { from: cur.from, to: prev.to }))
    } else if (cur.from > prev.to) {
      out.push(violation('config.scoring.bands', 'band_gap', { from: prev.to }))
    }
  }
  const last = sorted[sorted.length - 1]
  if (last.to < 1) out.push(violation('config.scoring.bands', 'band_gap', { from: last.to }))
  return out
}

function validateScoring(config: ExamProfileConfig): ExamProfileViolation[] {
  const out: ExamProfileViolation[] = []
  const { scoring, sections } = config
  if (!isFiniteNumber(scoring.pointsPerQuestion) || scoring.pointsPerQuestion <= 0) {
    out.push(violation('config.scoring.pointsPerQuestion', 'points_invalid'))
  }
  if (
    !isFiniteNumber(scoring.negativeFraction) ||
    scoring.negativeFraction < FRACTION_MIN ||
    scoring.negativeFraction >= FRACTION_MAX
  ) {
    out.push(
      violation('config.scoring.negativeFraction', 'negative_invalid', {
        min: FRACTION_MIN,
        max: FRACTION_MAX,
      }),
    )
  }
  if (scoring.passFraction !== null) {
    if (
      !isFiniteNumber(scoring.passFraction) ||
      scoring.passFraction <= FRACTION_MIN ||
      scoring.passFraction >= FRACTION_MAX
    ) {
      out.push(
        violation('config.scoring.passFraction', 'pass_fraction_invalid', {
          min: FRACTION_MIN,
          max: FRACTION_MAX,
        }),
      )
    }
  }
  if (scoring.sectionWeights) {
    const ids = new Set(sections.map((s) => s.id))
    for (const id of Object.keys(scoring.sectionWeights)) {
      if (!ids.has(id))
        out.push(violation('config.scoring.sectionWeights', 'weight_section_unknown', { id }))
    }
    const sum = Object.values(scoring.sectionWeights).reduce((acc, w) => acc + w, 0)
    if (ids.size > 0 && Math.abs(sum - SECTION_WEIGHT_TARGET) > WEIGHT_TOLERANCE) {
      out.push(
        violation('config.scoring.sectionWeights', 'weights_not_normalized', {
          sum: Math.round(sum * 1000) / 1000,
          target: SECTION_WEIGHT_TARGET,
        }),
      )
    }
  }
  out.push(...validateBands(scoring.bands))
  return out
}

/**
 * Every reason this draft cannot be saved, in a stable order (names, sections,
 * timing, scoring, bands). An empty list means the profile is valid.
 */
export function validateExamProfile(draft: ExamProfileDraft): ExamProfileViolation[] {
  const out: ExamProfileViolation[] = []
  if (isBlank(draft.nameEn) || isBlank(draft.nameAr)) {
    out.push(violation('name', 'name_missing'))
  }

  const { sections, timing } = draft.config
  if (sections.length === 0) out.push(violation('config.sections', 'no_sections'))

  const seen = new Set<string>()
  sections.forEach((section, i) => {
    if (!isBlank(section.id)) {
      if (seen.has(section.id)) {
        out.push(violation(`config.sections[${i}].id`, 'section_id_duplicate', { id: section.id }))
      }
      seen.add(section.id)
    }
  })

  if (
    !Number.isInteger(timing.totalMinutes) ||
    timing.totalMinutes < MIN_TOTAL_MINUTES ||
    timing.totalMinutes > MAX_TOTAL_MINUTES
  ) {
    out.push(
      violation('config.timing.totalMinutes', 'timing_total_invalid', {
        min: MIN_TOTAL_MINUTES,
        max: MAX_TOTAL_MINUTES,
      }),
    )
  }

  sections.forEach((section, i) => {
    out.push(...validateSection(section, i, timing.totalMinutes))
  })

  // ARE-003 rule 3: when every section is timed, their clocks are the total.
  const timed = sections.filter((s) => s.minutes !== null)
  if (sections.length > 0 && timed.length === sections.length) {
    const sum = timed.reduce((acc, s) => acc + (s.minutes ?? 0), 0)
    if (Number.isInteger(timing.totalMinutes) && sum !== timing.totalMinutes) {
      out.push(
        violation('config.timing.totalMinutes', 'section_minutes_not_total', {
          sum,
          total: timing.totalMinutes,
        }),
      )
    }
  }

  out.push(...validateScoring(draft.config))
  if (draft.config.retake) {
    const problem = retakePolicyProblem(draft.config.retake)
    if (problem === 'retake_hours_invalid') {
      out.push(
        violation('config.retake.hours', problem, { min: MIN_RETAKE_HOURS, max: MAX_RETAKE_HOURS }),
      )
    } else if (problem === 'retake_per_day_invalid') {
      out.push(
        violation('config.retake.perDay', problem, {
          min: MIN_RETAKES_PER_DAY,
          max: MAX_RETAKES_PER_DAY,
        }),
      )
    }
  }
  return out
}

/** True when the draft can be saved. */
export function isExamProfileValid(draft: ExamProfileDraft): boolean {
  return validateExamProfile(draft).length === 0
}

/** Count of questions a paper asks for at its smallest and largest. */
export function profileQuestionRange(config: ExamProfileConfig): { min: number; max: number } {
  return config.sections.reduce(
    (acc, s) => {
      const { min, max } = sectionCountBounds(s.count)
      return { min: acc.min + min, max: acc.max + max }
    },
    { min: 0, max: 0 },
  )
}
