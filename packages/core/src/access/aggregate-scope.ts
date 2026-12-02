/**
 * Aggregates over rows the reader cannot open (PRM-036). Pure: it takes the reader's rows and a
 * flag saying whether anything was withheld, and returns the same `AggregateResult` the arithmetic
 * produces plus `partial`.
 *
 * The rule that decides the whole shape: a hidden row must not be inferable from a total. So
 *
 *   - every aggregate runs over the rows THIS reader can see, and every denominator is their row
 *     count, not the owner's (rule 6). A mean over three visible rows is a mean of three, never a
 *     mean of five with two missing;
 *   - a count is the visible count. It is never the owner's total and never a range (rule 4);
 *   - `partial` is a boolean, never a number of hidden rows: the count of what was withheld is
 *     itself the leak this exists to prevent, so it never reaches the client;
 *   - a formula that reads a hidden row does not fall back to zero. Zero is a value somebody can
 *     plan on, so it becomes the error state `restricted input` (rule 3).
 */
import { aggregate, type AggregateResult } from '../databases/aggregates'
import type { CellValue, DatabaseProperty, RollupAggregation } from '../databases/types'

/** The error state a formula cell takes when one of its inputs is not readable (rule 3). */
export const RESTRICTED_INPUT = 'restricted input'

export interface ScopedAggregate extends AggregateResult {
  /** True when the reader's set is smaller than the owner's. Never says by how much. */
  partial: boolean
}

export interface ScopedAggregateInput {
  kind: RollupAggregation
  /** The values this reader may see, in row order. */
  visibleValues: readonly CellValue[]
  /** How many rows this reader may see. Every denominator uses this, never the owner's count. */
  visibleRows: number
  /** True when the relation reaches at least one row this reader cannot open. */
  hiddenReferences: boolean
  property?: DatabaseProperty
}

export function scopedAggregate(input: ScopedAggregateInput): ScopedAggregate {
  const result = aggregate(input.kind, input.visibleValues, {
    property: input.property,
    rows: input.visibleRows,
  })
  return { ...result, partial: input.hiddenReferences }
}

/**
 * A formula cell's error, or null when the formula may compute. `restricted input` is the whole
 * answer for a formula that reads a row the reader cannot open: not zero, not an empty string.
 */
export function scopedFormulaError(input: { hiddenReferences: boolean }): string | null {
  return input.hiddenReferences ? RESTRICTED_INPUT : null
}

/** A column is partial when any of its cells is, so sorting can say the order is the reader's. */
export function columnIsPartial(partials: readonly boolean[]): boolean {
  return partials.some(Boolean)
}

/**
 * Splits rows by what the reader may open. The count of hidden rows stays inside this function's
 * caller: what travels onward is the visible list and one boolean.
 */
export function scopedRows<T>(
  rows: readonly T[],
  canRead: (row: T) => boolean,
): { visible: T[]; hidden: boolean } {
  const visible: T[] = []
  let hidden = false
  for (const row of rows) {
    if (canRead(row)) visible.push(row)
    else hidden = true
  }
  return { visible, hidden }
}
