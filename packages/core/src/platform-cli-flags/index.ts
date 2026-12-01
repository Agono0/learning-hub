/**
 * @file index.ts
 * @description CLI numeric flag parsing rules (spec 25, PLAT-1017).
 *
 * Pure, no I/O. `Number('abc')` is NaN and `Number('')` is 0, and both reach SQL `LIMIT` (NaN binds
 * as NULL, -1 means "no limit") and scoring engines that then print NaN (rule 1). `numFlag` accepts
 * a finite number only and otherwise throws a one-line `FlagError` (rule 2), a distinct class so the
 * dispatch layer can tell usage errors from crashes (rule 3). Validation happens at parse time
 * (rule 4).
 */

export class FlagError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FlagError'
  }
}

export interface NumFlagOptions {
  /** Reject fractions. */
  int?: boolean
  min?: number
  max?: number
}

/** Parse a flag's raw value; absent or empty gives the fallback, anything else must be finite. */
export function numFlag(
  raw: string | undefined,
  name: string,
  fallback: number,
  opts: NumFlagOptions = {},
): number {
  if (raw === undefined || raw.trim() === '') return fallback
  const text = raw.trim()
  const n = Number(text)
  const range =
    opts.min !== undefined && opts.max !== undefined
      ? ` between ${opts.min} and ${opts.max}`
      : opts.min !== undefined
        ? ` >= ${opts.min}`
        : opts.max !== undefined
          ? ` <= ${opts.max}`
          : ''
  const kind = opts.int ? 'an integer' : 'a number'
  const fail = () => new FlagError(`${name} must be ${kind}${range}, got "${raw}"`)
  if (!Number.isFinite(n) || /^0x|^[+-]?0b|^[+-]?0o/i.test(text)) throw fail()
  if (opts.int && !Number.isInteger(n)) throw fail()
  if (opts.min !== undefined && n < opts.min) throw fail()
  if (opts.max !== undefined && n > opts.max) throw fail()
  return n
}

/** A FlagError is a usage error, rendered differently from a crash (rule 3, notes). */
export function isUsageError(error: unknown): boolean {
  return error instanceof FlagError
}
