/**
 * Half marks and the one rounding rule (spec LMS-152). A course says whether half marks are
 * allowed and how a mark rounds; rounding happens once, at release, and the raw value stays.
 */
import type { RoundingRule } from './scale'

export function isHalf(value: number): boolean {
  return (
    Number.isFinite(value) &&
    Math.abs(value * 2 - Math.round(value * 2)) < 1e-9 &&
    Math.abs(value - Math.round(value)) > 1e-9
  )
}

export function checkHalfMarks(
  value: number,
  allowed: boolean,
): { ok: true; value: number } | { ok: false; code: 'half_not_allowed' } {
  if (!Number.isFinite(value)) return { ok: false, code: 'half_not_allowed' }
  if (!allowed && isHalf(value)) return { ok: false, code: 'half_not_allowed' }
  return { ok: true, value }
}

/** Round half up, or round half to even. Applied once, to the released value. */
export function roundMark(value: number, rule: RoundingRule): number {
  const floor = Math.floor(value)
  const rest = value - floor
  if (Math.abs(rest - 0.5) < 1e-9) {
    if (rule === 'half_up') return floor + 1
    return floor % 2 === 0 ? floor : floor + 1
  }
  return Math.round(value)
}

export interface ReleasedMark {
  raw: number
  released: number
  rounded: boolean
  rule: RoundingRule
  /** True when rounding moved the mark across the pass mark; the teacher sees the raw value. */
  crossedPass: boolean
}

export function releaseMark(
  raw: number,
  opts: { rounding: RoundingRule; halfMarks: boolean; passMark?: number },
): { ok: true; mark: ReleasedMark } | { ok: false; code: 'half_not_allowed' | 'not_a_number' } {
  if (!Number.isFinite(raw)) return { ok: false, code: 'not_a_number' }
  const half = checkHalfMarks(raw, opts.halfMarks)
  if (!half.ok) return half
  const released = roundMark(raw, opts.rounding)
  const crossedPass =
    typeof opts.passMark === 'number' && released >= opts.passMark !== raw >= opts.passMark
  return {
    ok: true,
    mark: { raw, released, rounded: released !== raw, rule: opts.rounding, crossedPass },
  }
}
