/**
 * Row-level recompute for formula properties (DBS-064).
 *
 * Formulas are evaluated in dependency order so a formula can read another
 * formula's value. A formula that sits in a cycle, or reads one, gets a #CYCLE
 * error instead of a value. Parse results are cached per formula text by the
 * caller through `parseCache`.
 */
import { detectCycles, formulaTextOf, resolveReference, type FormulaPropertyLike } from './deps'
import { evaluateFormula } from './evaluate'
import { parseFormula } from './parser'
import {
  ERROR_LABELS,
  type FormulaContext,
  type FormulaError,
  type FormulaValue,
  type ParseResult,
} from './types'

export type FormulaCell = { ok: true; value: FormulaValue } | { ok: false; error: FormulaError }

export type ParseCache = Map<string, ParseResult>

const cycleError = (): FormulaError => ({
  code: 'cycle_error',
  message: 'Formulas refer to each other in a loop',
  line: 1,
  column: 1,
  index: 0,
  label: ERROR_LABELS.cycle_error,
})

/** Property ids of formulas in evaluation order (dependencies first). Cyclic ones are omitted. */
export function formulaOrder(properties: readonly FormulaPropertyLike[]): {
  order: string[]
  cyclic: Set<string>
} {
  const report = detectCycles(properties)
  const cyclic = new Set(report.cycles.flat())
  const formulas = properties.filter(
    (p) => formulaTextOf(p) !== null && (p.deletedAt === null || p.deletedAt === undefined),
  )
  const deps = new Map<string, string[]>()
  for (const p of formulas) {
    const parsed = parseFormula(formulaTextOf(p) as string)
    const ids = parsed.ok
      ? parsed.formula.references
          .map((name) => resolveReference(properties, name))
          .filter((t): t is FormulaPropertyLike => !!t && formulaTextOf(t) !== null)
          .map((t) => t.id)
      : []
    deps.set(p.id, ids)
  }
  const order: string[] = []
  const done = new Set<string>()
  const visit = (id: string) => {
    if (done.has(id)) return
    done.add(id)
    for (const d of deps.get(id) ?? []) if (!cyclic.has(d)) visit(d)
    if (!cyclic.has(id)) order.push(id)
  }
  for (const p of formulas) visit(p.id)
  return { order, cyclic }
}

/** Evaluates every formula property for one row. Keys are property ids. */
export function computeRowFormulas(
  base: FormulaContext,
  parseCache: ParseCache = new Map(),
): Record<string, FormulaCell> {
  const { order, cyclic } = formulaOrder(base.properties)
  const out: Record<string, FormulaCell> = {}
  const values: Record<string, FormulaValue> = { ...(base.formulaValues ?? {}) }
  for (const id of cyclic) out[id] = { ok: false, error: cycleError() }
  const byId = new Map(base.properties.map((p) => [p.id, p as FormulaPropertyLike]))
  for (const id of order) {
    const text = formulaTextOf(byId.get(id) as FormulaPropertyLike) as string
    let parsed = parseCache.get(text)
    if (!parsed) {
      parsed = parseFormula(text)
      parseCache.set(text, parsed)
    }
    if (!parsed.ok) {
      out[id] = { ok: false, error: parsed.error }
      continue
    }
    const result = evaluateFormula(parsed.formula.ast, { ...base, formulaValues: values })
    if (result.ok) {
      values[id] = result.value
      out[id] = { ok: true, value: result.value }
    } else {
      out[id] = { ok: false, error: result.error }
    }
  }
  return out
}
