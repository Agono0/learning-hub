/**
 * Public surface of the database formula engine (spec 03-databases,
 * DBS-060 to DBS-065).
 *
 * Nothing here is wired into the property registry yet: the property type and the
 * cell rendering land as a separate additive change after the editor and grid
 * work merges, so this module stays a pure library until then.
 */
export * from './types'
export { tokenize, normalizeDigits, normalizeQuotes, FormulaSyntaxError } from './lexer'
export type { Token, TokenKind } from './lexer'
export { parseFormula, inferType, referencesOf } from './parser'
export * from './functions'
export { evaluateFormula, findProperty, storedCellValue } from './evaluate'
export { detectCycles, formulaTextOf, resolveReference, rewritePropertyReference } from './deps'
export { computeRowFormulas, formulaOrder } from './recompute'
export type { FormulaCell, ParseCache } from './recompute'
export type { CycleReport, FormulaPropertyLike, RewriteResult } from './deps'

import { parseFormula } from './parser'
import { evaluateFormula } from './evaluate'
import type { EvalResult, FormulaContext } from './types'

/**
 * Parses and evaluates formula text in one call. A parse failure comes back as the
 * same error shape an evaluation failure uses, so a cell can render either.
 */
export function evaluateFormulaText(text: string, ctx: FormulaContext): EvalResult {
  const parsed = parseFormula(text)
  if (!parsed.ok) return { ok: false, error: parsed.error }
  return evaluateFormula(parsed.formula.ast, ctx)
}
