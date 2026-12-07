/**
 * Value model, AST and errors for the database formula language.
 *
 * Spec: 03-databases/04-formulas-and-calculations.md, recorded in docs/spec-inventory.md
 * (DBS-060 language and parser, DBS-062 safe evaluation, DBS-063 result types).
 *
 * This module is pure: no storage, network or DOM. Everything a formula may read
 * arrives through `FormulaContext`, and the clock, time zone and week start are
 * injected so date functions are testable (DBS-061).
 */

export type FormulaType = 'number' | 'text' | 'boolean' | 'date' | 'list' | 'empty' | 'any'

/** A calendar day, or a day with a clock time when `hasTime` is true. */
export interface FormulaDate {
  kind: 'date'
  /** `YYYY-MM-DD` for an all-day value, or an ISO timestamp with an offset when timed. */
  start: string
  end?: string
  hasTime: boolean
}

export interface FormulaList {
  kind: 'list'
  items: FormulaValue[]
}

/** Values a formula can produce. `null` is the empty value, not an error. */
export type FormulaValue = number | string | boolean | FormulaDate | FormulaList | null

export type FormulaErrorCode =
  | 'parse_error'
  | 'name_error'
  | 'type_error'
  | 'value_error'
  | 'divide_by_zero'
  | 'reference_error'
  | 'cycle_error'
  | 'budget_error'
  | 'depth_error'

/** The short label a cell shows in place of a value (DBS-062, DBS-063). */
export const ERROR_LABELS: Record<FormulaErrorCode, string> = {
  parse_error: '#PARSE',
  name_error: '#NAME',
  type_error: '#TYPE',
  value_error: '#VALUE',
  divide_by_zero: '#DIV/0',
  reference_error: '#REF',
  cycle_error: '#CYCLE',
  budget_error: '#BUDGET',
  depth_error: '#DEPTH',
}

/** Raised inside evaluation; `evaluateFormula` converts it into an EvalResult. */
export class FormulaRuntimeError extends Error {
  constructor(
    readonly code: FormulaErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'FormulaRuntimeError'
  }
}

export interface Position {
  /** 1-based line. */
  line: number
  /** 1-based column, counted in code points. */
  column: number
  /** 0-based offset into the source text. */
  index: number
}

export interface FormulaError extends Position {
  code: FormulaErrorCode
  message: string
  /** Short cell label, from ERROR_LABELS. */
  label: string
}

export type BinaryOp =
  '+' | '-' | '*' | '/' | '%' | '^' | '==' | '!=' | '<' | '<=' | '>' | '>=' | 'and' | 'or'

export type UnaryOp = '-' | '+' | 'not'

export type FormulaNode =
  | { kind: 'literal'; value: FormulaValue; type: FormulaType; at: Position }
  | { kind: 'prop'; name: string; at: Position }
  | { kind: 'name'; name: string; at: Position }
  | { kind: 'unary'; op: UnaryOp; operand: FormulaNode; at: Position }
  | { kind: 'binary'; op: BinaryOp; left: FormulaNode; right: FormulaNode; at: Position }
  | { kind: 'call'; name: string; args: FormulaNode[]; at: Position }
  | { kind: 'method'; receiver: FormulaNode; name: string; args: FormulaNode[]; at: Position }
  | { kind: 'lambda'; params: string[]; body: FormulaNode; at: Position }
  | { kind: 'list'; items: FormulaNode[]; at: Position }

/** The row a formula is evaluated against. Structural, so callers pass their own row type. */
export interface FormulaRow {
  /** The row's own id. `id()` returns it, so a formula can name the row it is computed for. */
  id: string
  title: string
  values: Record<string, unknown>
  createdAt: number
  updatedAt: number
}

export interface FormulaOption {
  id: string
  label: string
}

/** Structural property shape; mirrors DatabaseProperty without importing it. */
export interface FormulaProperty {
  id: string
  name: string
  type: string
  deletedAt?: number | null
  config?: { options?: FormulaOption[] }
}

/**
 * One row reached through a relation property. `value` reads a property of that
 * row by name and returns null when the row has no such property.
 */
export interface FormulaRelatedRow {
  id: string
  title: string
  value(name: string): FormulaValue
}

/**
 * Rows a relation property points at, by relation property name (FN-084 to
 * FN-086). The engine never loads storage itself: a caller that has the related
 * database supplies this, and an absent resolver makes those functions empty.
 */
export type FormulaRelationResolver = (relationName: string) => FormulaRelatedRow[]

export interface FormulaContext {
  row: FormulaRow
  properties: readonly FormulaProperty[]
  /** Milliseconds since the epoch. Injected so `now`/`today` are testable. */
  now: number
  /** IANA zone used by date functions. */
  timeZone: string
  /** First day of the week for `weekday` and `startOf(date, "week")`. */
  weekStart: 'monday' | 'sunday' | 'saturday'
  /** Evaluation steps allowed before #BUDGET. Defaults to 100,000 (DBS-062). */
  stepBudget?: number
  /** Nesting depth allowed before #DEPTH. Defaults to 64. */
  depthLimit?: number
  /** Already-computed sibling formulas, keyed by property id. */
  formulaValues?: Record<string, FormulaValue>
  /** Injected related rows; absent resolver returns an empty relation. */
  relations?: FormulaRelationResolver
  /** Locale for text comparisons and sorting. Defaults to `en`. */
  locale?: string
}

export interface ParsedFormula {
  ast: FormulaNode
  /** Distinct property names referenced through prop("..."), in first-use order. */
  references: string[]
}

export type ParseResult = { ok: true; formula: ParsedFormula } | { ok: false; error: FormulaError }

export type EvalResult =
  { ok: true; value: FormulaValue; type: FormulaType } | { ok: false; error: FormulaError }

export const DEFAULT_STEP_BUDGET = 100_000
export const DEFAULT_DEPTH_LIMIT = 64
export const MAX_FORMULA_BYTES = 100_000

export function isFormulaDate(value: unknown): value is FormulaDate {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { kind?: string }).kind === 'date' &&
    typeof (value as FormulaDate).start === 'string'
  )
}

export function isFormulaList(value: unknown): value is FormulaList {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { kind?: string }).kind === 'list' &&
    Array.isArray((value as FormulaList).items)
  )
}

export function typeOfValue(value: FormulaValue): FormulaType {
  if (value === null) return 'empty'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'string') return 'text'
  if (typeof value === 'boolean') return 'boolean'
  if (isFormulaDate(value)) return 'date'
  return 'list'
}
