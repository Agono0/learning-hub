/**
 * Unique id and auto-number properties (DBS-191, DBS-024).
 *
 * Both store the numeric part only, so changing a prefix re-labels existing rows without touching
 * their stored value or the links that point at them (DBS-191 rule 4). Numbers come from a counter
 * the caller owns: this module never allocates, it formats and validates, so the transaction that
 * assigns a number stays in one place and a failed insert never consumes one (rule 2).
 */
import { DatabaseError, type CellValue, type PropertyConfig, type PropertyType } from './types'

export const AUTO_NUMBER_LIMITS = {
  minDigits: 3,
  maxDigits: 8,
  defaultDigits: 4,
  prefixChars: 10,
} as const

/** Types whose cell is a server-assigned number with an optional display prefix. */
export function isIdProperty(type: PropertyType): boolean {
  return type === 'unique_id' || type === 'auto_number'
}

export function validateAutoNumberConfig(config: PropertyConfig): void {
  if (config.prefix !== undefined) {
    if (typeof config.prefix !== 'string' || config.prefix.length > AUTO_NUMBER_LIMITS.prefixChars)
      throw new DatabaseError('invalid_config', 'A prefix is at most ten characters')
  }
  if (config.digits !== undefined) {
    const digits = config.digits
    if (
      !Number.isInteger(digits) ||
      digits < AUTO_NUMBER_LIMITS.minDigits ||
      digits > AUTO_NUMBER_LIMITS.maxDigits
    )
      throw new DatabaseError('invalid_config', 'Digits must be a whole number from 3 to 8')
  }
}

/** "TASK-0042": the prefix when there is one, then the number padded to the configured width. */
export function formatAutoNumber(value: number, config: PropertyConfig = {}): string {
  const digits = config.digits ?? AUTO_NUMBER_LIMITS.defaultDigits
  const padded = String(Math.trunc(value)).padStart(digits, '0')
  return config.prefix ? `${config.prefix}-${padded}` : padded
}

/** The numeric part of a stored id cell, or null when the cell holds no number. */
export function parseAutoNumber(value: CellValue): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : null
}

/**
 * The next number for a database counter. Deleted rows keep their number, so this never looks at
 * the rows; it only refuses to wrap past the safe integer range.
 */
export function nextAutoNumber(counter: number): number {
  if (!Number.isSafeInteger(counter) || counter < 0)
    throw new DatabaseError('invalid_counter', 'A counter is a nonnegative safe integer')
  if (counter >= Number.MAX_SAFE_INTEGER)
    throw new DatabaseError('invalid_counter', 'The counter is exhausted')
  return counter + 1
}

/** Validates a stored id cell: a nonnegative integer, never a formatted string. */
export function validateAutoNumberValue(value: unknown): asserts value is number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0)
    throw new DatabaseError('invalid_value', 'An id cell stores a nonnegative whole number')
}
