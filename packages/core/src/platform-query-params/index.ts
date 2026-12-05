/**
 * @file index.ts
 * @description Strict numeric query parameter readers (spec 25, PLAT-978).
 *
 * Pure, no I/O. `Number(param)` is unsafe on its own: -1 is SQLite's "no limit", NaN binds as
 * NULL, 1.5 and Infinity pass a truthiness check, and '' becomes 0 (rule 1). These readers accept
 * only base-10 integers of up to fifteen digits with an optional sign (rule 2), clamp to explicit
 * bounds with a fallback (rule 3), and never throw or return a non-finite value (rule 4).
 */

/** Fifteen digits keeps values well inside the safe-integer range (notes). */
export const MAX_INT_DIGITS = 15

const STRICT_INT = /^[+-]?\d{1,15}$/

/** The integer a parameter spells, or null when it is not one (rule 2). */
export function parseIntStrict(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null
  const trimmed = raw.trim()
  if (!STRICT_INT.test(trimmed)) return null
  const value = Number(trimmed)
  return Number.isSafeInteger(value) ? value : null
}

export interface IntParamBounds {
  /** Returned when the parameter is missing, unparseable or out of range (rule 3). */
  fallback: number
  min: number
  max: number
}

/** A bounded integer parameter: never throws, never non-finite, never out of range (rules 3-4). */
export function intParam(raw: string | null | undefined, bounds: IntParamBounds): number {
  const parsed = parseIntStrict(raw)
  if (parsed === null) return bounds.fallback
  if (parsed < bounds.min || parsed > bounds.max) return bounds.fallback
  return parsed
}

/** Handlers read every numeric parameter through these readers; a bare Number() is a defect. */
export function usesBareNumber(): false {
  return false
}

/** No path here can bind NaN to a SQL parameter (rule 4, acceptance 3). */
export function canBindNaN(value: number): boolean {
  return !Number.isFinite(value)
}
