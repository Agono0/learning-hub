/**
 * Dependency analysis for formula properties (DBS-060.2, DBS-062.2).
 *
 * Two things live here: the rename rewrite that keeps formulas working when a
 * property is renamed, and the cycle check that refuses a save when formulas
 * reference each other in a loop.
 */
import { tokenize } from './lexer'
import { parseFormula } from './parser'
import { ERROR_LABELS, type FormulaError, type FormulaProperty } from './types'

export interface FormulaPropertyLike extends FormulaProperty {
  config?: { options?: { id: string; label: string }[]; formula?: string }
}

/** The formula text stored on a property, or null when it has none. */
export function formulaTextOf(property: FormulaPropertyLike): string | null {
  const text = property.config?.formula
  if (typeof text !== 'string' || !text.trim()) return null
  return text
}

export function resolveReference(
  properties: readonly FormulaPropertyLike[],
  name: string,
): FormulaPropertyLike | undefined {
  const active = properties.filter(
    (property) => property.deletedAt === null || property.deletedAt === undefined,
  )
  const exact = active.find((property) => property.name === name)
  if (exact) return exact
  const key = name.trim().toLowerCase()
  return active.find((property) => property.name.trim().toLowerCase() === key)
}

export interface CycleReport {
  /** Each cycle is a list of property ids in reference order, starting at its smallest id. */
  cycles: string[][]
  /** Properties whose formula text does not parse; they cannot join the graph. */
  unparsed: { propertyId: string; error: FormulaError }[]
}

/**
 * Finds circular references between formula properties. A database is refused on
 * save when this returns any cycle (DBS-062 acceptance).
 */
export function detectCycles(properties: readonly FormulaPropertyLike[]): CycleReport {
  const formulaProperties = properties.filter(
    (property) =>
      (property.type === 'formula' || formulaTextOf(property) !== null) &&
      (property.deletedAt === null || property.deletedAt === undefined),
  )

  const edges = new Map<string, string[]>()
  const unparsed: { propertyId: string; error: FormulaError }[] = []

  for (const property of formulaProperties) {
    const text = formulaTextOf(property)
    if (!text) {
      edges.set(property.id, [])
      continue
    }
    const parsed = parseFormula(text)
    if (!parsed.ok) {
      unparsed.push({ propertyId: property.id, error: parsed.error })
      edges.set(property.id, [])
      continue
    }
    const targets: string[] = []
    for (const name of parsed.formula.references) {
      const target = resolveReference(properties, name)
      if (target && formulaProperties.some((candidate) => candidate.id === target.id)) {
        targets.push(target.id)
      }
    }
    edges.set(property.id, targets)
  }

  const WHITE = 0
  const GREY = 1
  const BLACK = 2
  const colour = new Map<string, number>()
  const stack: string[] = []
  const seen = new Set<string>()
  const cycles: string[][] = []

  const visit = (id: string) => {
    colour.set(id, GREY)
    stack.push(id)
    for (const next of edges.get(id) ?? []) {
      const state = colour.get(next) ?? WHITE
      if (state === GREY) {
        const start = stack.indexOf(next)
        if (start >= 0) {
          const cycle = stack.slice(start)
          const key = [...cycle].sort().join('>')
          if (!seen.has(key)) {
            seen.add(key)
            cycles.push(rotateToSmallest(cycle))
          }
        }
        continue
      }
      if (state === WHITE) visit(next)
    }
    stack.pop()
    colour.set(id, BLACK)
  }

  for (const property of formulaProperties) {
    if ((colour.get(property.id) ?? WHITE) === WHITE) visit(property.id)
  }

  return { cycles, unparsed }
}

function rotateToSmallest(cycle: string[]): string[] {
  if (cycle.length === 0) return cycle
  let best = 0
  for (let index = 1; index < cycle.length; index += 1) {
    if ((cycle[index] as string) < (cycle[best] as string)) best = index
  }
  return [...cycle.slice(best), ...cycle.slice(0, best)]
}

export type RewriteResult =
  { ok: true; text: string; replaced: number } | { ok: false; error: FormulaError }

/**
 * Rewrites `prop("Old")` to `prop("New")` in a formula so a rename keeps the
 * formula working (DBS-060 acceptance). Matching ignores case and surrounding
 * spaces, and every occurrence is rewritten.
 */
export function rewritePropertyReference(
  expression: string,
  oldName: string,
  newName: string,
): RewriteResult {
  const target = oldName.trim().toLowerCase()
  let tokens
  try {
    tokens = tokenize(expression)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid formula'
    return {
      ok: false,
      error: {
        code: 'parse_error',
        message,
        line: 1,
        column: 1,
        index: 0,
        label: ERROR_LABELS.parse_error,
      },
    }
  }

  const spans: { start: number; end: number }[] = []
  for (let index = 0; index + 2 < tokens.length; index += 1) {
    const head = tokens[index]
    const open = tokens[index + 1]
    const name = tokens[index + 2]
    if (!head || !open || !name) continue
    if (head.kind !== 'identifier' || head.text.toLowerCase() !== 'prop') continue
    if (open.kind !== 'punct' || open.text !== '(') continue
    if (name.kind !== 'string') continue
    const value = String(name.value ?? '')
      .trim()
      .toLowerCase()
    if (value !== target) continue
    spans.push({ start: name.start, end: name.end })
  }

  if (spans.length === 0) return { ok: true, text: expression, replaced: 0 }

  const quoted = JSON.stringify(newName)
  let text = ''
  let cursor = 0
  for (const span of spans) {
    text += expression.slice(cursor, span.start) + quoted
    cursor = span.end
  }
  text += expression.slice(cursor)
  return { ok: true, text, replaced: spans.length }
}
