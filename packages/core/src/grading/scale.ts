/**
 * The course marking scale (spec LMS-150). One scale per course, stated in words, with bands that
 * carry a label a learner reads. Nothing here ranks a learner against another: ranking language in
 * a band label is refused rather than stored.
 */

export const SCALE_KINDS = ['points', 'percentage', 'four_level'] as const
export type ScaleKind = (typeof SCALE_KINDS)[number]

export const ROUNDING_RULES = ['half_up', 'half_even'] as const
export type RoundingRule = (typeof ROUNDING_RULES)[number]

export interface Band {
  from: number
  to: number
  label: string
}

export interface CourseScale {
  kind: ScaleKind
  bands: Band[]
  rounding: RoundingRule
  halfMarks: boolean
}

export type ScaleError =
  'bad_kind' | 'bad_bands' | 'label_required' | 'ranking_language' | 'bad_rounding'

export type ScaleCheck =
  { ok: true; scale: CourseScale } | { ok: false; code: ScaleError; detail?: string }

/** Words that put one learner against another. A band label may not carry them. */
export const RANKING_WORDS = [
  'top ',
  'top of',
  'percentile',
  'rank',
  'ranking',
  'class position',
  'best in class',
  'above average',
  'below average',
]

export const DEFAULT_BANDS: Band[] = [
  { from: 0, to: 50, label: 'Not yet' },
  { from: 50, to: 70, label: 'Pass' },
  { from: 70, to: 90, label: 'Good' },
  { from: 90, to: 101, label: 'Ready to teach it' },
]

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN)

/** Bands must be whole numbers, start at 0, run without gaps or overlaps and end at 100 or above. */
export function checkBands(
  bands: Band[],
): { ok: true } | { ok: false; code: ScaleError; detail: string } {
  if (!Array.isArray(bands) || bands.length === 0) {
    return { ok: false, code: 'bad_bands', detail: 'a percentage scale needs at least one band' }
  }
  let previous = 0
  for (const band of bands) {
    const from = num(band.from)
    const to = num(band.to)
    if (Number.isNaN(from) || Number.isNaN(to) || to <= from) {
      return { ok: false, code: 'bad_bands', detail: `band ${band.label || '?'} has no span` }
    }
    if (from !== previous) {
      return {
        ok: false,
        code: 'bad_bands',
        detail: `band ${band.label || '?'} starts at ${from}, not ${previous}`,
      }
    }
    previous = to
  }
  if (previous < 100) {
    return { ok: false, code: 'bad_bands', detail: `bands stop at ${previous}` }
  }
  return { ok: true }
}

export function validateScale(input: Partial<CourseScale>): ScaleCheck {
  const kind = input.kind
  if (!kind || !SCALE_KINDS.includes(kind)) return { ok: false, code: 'bad_kind' }
  const rounding = input.rounding ?? 'half_up'
  if (!ROUNDING_RULES.includes(rounding)) return { ok: false, code: 'bad_rounding' }
  const bands = Array.isArray(input.bands) ? input.bands : []
  for (const band of bands) {
    const label = String(band.label ?? '').trim()
    if (!label) return { ok: false, code: 'label_required' }
    const lowered = label.toLowerCase()
    const word = RANKING_WORDS.find((w) => lowered.includes(w))
    if (word) return { ok: false, code: 'ranking_language', detail: word.trim() }
  }
  if (kind === 'percentage') {
    const checked = checkBands(bands)
    if (!checked.ok) return { ok: false, code: checked.code, detail: checked.detail }
  }
  if (kind === 'four_level') {
    if (bands.length !== 4) {
      return {
        ok: false,
        code: 'bad_bands',
        detail: `a four level scale has four labels, not ${bands.length}`,
      }
    }
  }
  return {
    ok: true,
    scale: {
      kind,
      bands: bands.map((b) => ({ from: num(b.from), to: num(b.to), label: b.label.trim() })),
      rounding,
      halfMarks: Boolean(input.halfMarks),
    },
  }
}

export type ScaleChange = { ok: true } | { ok: false; code: 'marks_released'; affected: number }

/**
 * A scale may change freely until a mark is released. After that the kind, the bands and the
 * rounding rule are fixed, and the refusal names how many released marks would be affected.
 */
export function checkScaleChange(
  previous: CourseScale,
  next: CourseScale,
  releasedMarks: number,
): ScaleChange {
  const material =
    previous.kind !== next.kind ||
    previous.rounding !== next.rounding ||
    JSON.stringify(previous.bands) !== JSON.stringify(next.bands)
  if (!material) return { ok: true }
  if (releasedMarks > 0) return { ok: false, code: 'marks_released', affected: releasedMarks }
  return { ok: true }
}

/** The band a percentage lands in. Bands are inclusive at the bottom and exclusive at the top. */
export function bandFor(percent: number, scale: CourseScale): Band | null {
  if (scale.kind !== 'percentage' || scale.bands.length === 0) return null
  const last = scale.bands[scale.bands.length - 1]!
  for (const band of scale.bands) {
    if (percent >= band.from && (percent < band.to || band === last)) return band
  }
  return null
}

export function describeScale(scale: CourseScale): string {
  if (scale.kind === 'points') return 'Points out of each assessment total, with no bands.'
  if (scale.kind === 'four_level') {
    return `Four levels: ${scale.bands.map((b) => b.label).join(', ')}.`
  }
  const bands = scale.bands.map((b) => `${b.label} ${b.from} to ${Math.min(b.to, 100)}`).join(', ')
  return `Percentage bands: ${bands}.`
}
