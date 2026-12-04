/**
 * How a formula column shows its result (spec 19.3 DBS-063).
 *
 * The rules are `@learning-hub/core/databases/formula/result-display`: the module decides the type a
 * formula's result is shown as, which formats the author may choose, and whether the branches return
 * more than one concrete type. This file is the reader that turns that decision into a cell's text and
 * a column's warning, using the format the author stored on the property.
 *
 * Nothing here evaluates a formula: the value comes from `computeFormulaTable`, and an error cell is
 * shown exactly as the evaluator reported it.
 */
import { formulaCellText, type CellValue } from '@learning-hub/core/databases/index'
import { parseFormula } from '@learning-hub/core/databases/formula/index'
import type { FormulaCell } from '@learning-hub/core/databases/formula/index'
import { resultDisplayOf } from '@learning-hub/core/databases/formula/result-display'
import type { FormulaType } from '@learning-hub/core/databases/formula/types'
import { formatAppNumber } from './format'

export interface FormulaColumnDisplay {
  /** The type the column's cells are shown as; a mixed formula falls back to text. */
  type: FormulaType
  /** The formats the author may choose for this result, empty when none apply. */
  formats: readonly string[]
  /** True when the formula's branches return more than one concrete type (DBS-063.2). */
  mixed: boolean
}

/**
 * The display a formula property shows in, or null when the formula does not parse (the evaluator
 * already reports that error on every cell, so the column needs no second one).
 */
export function formulaColumnDisplay(formula: string | undefined): FormulaColumnDisplay | null {
  if (!formula || formula.trim() === '') return null
  const parsed = parseFormula(formula)
  if (!parsed.ok) return null
  const display = resultDisplayOf(parsed.formula.ast)
  return {
    type: display.type,
    formats: display.config.formats,
    mixed: display.warning !== null,
  }
}

/**
 * The text of one formula cell, with the author's stored format applied to a number.
 *
 * Only a number takes a format: percent shows the value as a share of one hundred and currency uses
 * the currency the author named. Everything else, including every error, is what the evaluator said.
 */
export function formulaCellDisplay(
  cell: FormulaCell | undefined,
  format: 'plain' | 'percent' | 'currency' | undefined,
  currency?: string,
): string {
  const text = formulaCellText(cell)
  if (!cell || !cell.ok) return text
  const value: CellValue | undefined = cell.value as CellValue | undefined
  if (typeof value !== 'number' || !Number.isFinite(value)) return text
  if (format === 'percent') return `${formatAppNumber(value * 100)}%`
  if (format === 'currency' && currency) {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value)
    } catch {
      return text
    }
  }
  return text
}
