/**
 * Connects the pure formula engine (./formula) to database state.
 *
 * Formula values are computed on read and never stored per row. Saving a
 * property refuses a formula loop, and renaming a property rewrites formulas
 * that reference it (DBS-060, DBS-062).
 */
import {
  assertSafePattern,
  computeRowFormulas,
  detectCycles,
  formulaTextOf,
  rewritePropertyReference,
  storedCellValue,
  type FormulaCell,
  type FormulaRelationResolver,
  type ParseCache,
} from './formula/index'
import { parseFormula } from './formula/index'
import type { FormulaNode, FormulaRelatedRow } from './formula/index'
import { DatabaseError, type DatabaseProperty, type DatabaseRow, type DatabaseState } from './types'

export type FormulaTable = Map<string, Record<string, FormulaCell>>

export interface FormulaOptions {
  now?: number
  timeZone?: string
  weekStart?: 'monday' | 'sunday' | 'saturday'
  locale?: string
  /** Related rows for `rel`, `lookup` and `rollup`; defaults to this database's own rows. */
  relations?: (row: DatabaseRow) => FormulaRelationResolver
}

function active(properties: readonly DatabaseProperty[]) {
  return properties.filter((p) => p.deletedAt === null)
}

/** Throws `formula_cycle` when formula properties refer to each other in a loop. */
export function assertNoFormulaCycles(properties: readonly DatabaseProperty[]): void {
  const report = detectCycles(active(properties))
  if (report.cycles.length > 0)
    throw new DatabaseError('formula_cycle', 'Formulas refer to each other in a loop')
}

/**
 * Patterns a formula hands to `regexReplace` (FN-010). They are collected from
 * the parsed formula so the same check runs when the property is saved as it
 * does when the cell is evaluated.
 */
function regexPatternsOf(node: FormulaNode): string[] {
  const found: string[] = []
  const literal = (candidate: FormulaNode | undefined): string | null =>
    candidate && candidate.kind === 'literal' && typeof candidate.value === 'string'
      ? candidate.value
      : null
  const visit = (current: FormulaNode) => {
    switch (current.kind) {
      case 'call': {
        if (current.name === 'regexreplace') {
          const pattern = literal(current.args[1])
          if (pattern !== null) found.push(pattern)
        }
        current.args.forEach(visit)
        return
      }
      case 'method': {
        if (current.name === 'regexreplace') {
          const pattern = literal(current.args[0])
          if (pattern !== null) found.push(pattern)
        }
        visit(current.receiver)
        current.args.forEach(visit)
        return
      }
      case 'lambda':
        visit(current.body)
        return
      case 'list':
        current.items.forEach(visit)
        return
      case 'unary':
        visit(current.operand)
        return
      case 'binary':
        visit(current.left)
        visit(current.right)
        return
      default:
        return
    }
  }
  visit(node)
  return found
}

/**
 * Refuses a save that stores a formula loop (DBS-062) or a `regexReplace` pattern
 * that would need backtracking (FN-010). A pattern is rejected here, at save
 * time, rather than when a cell happens to evaluate it.
 */
export function assertFormulaSaveable(properties: readonly DatabaseProperty[]): void {
  assertNoFormulaCycles(properties)
  for (const property of active(properties)) {
    const text = formulaTextOf(property)
    if (text === null) continue
    const parsed = parseFormula(text)
    if (!parsed.ok) continue
    for (const pattern of regexPatternsOf(parsed.formula.ast)) {
      try {
        assertSafePattern(pattern)
      } catch (error) {
        throw new DatabaseError(
          'invalid_formula',
          `${property.name} uses a pattern that would need backtracking: ${
            error instanceof Error ? error.message : 'rejected'
          }`,
        )
      }
    }
  }
}

/** Rewrites `prop("Old")` to `prop("New")` in every formula property after a rename. */
export function renameFormulaReferences(
  properties: DatabaseProperty[],
  oldName: string,
  newName: string,
): DatabaseProperty[] {
  return properties.map((p) => {
    if (p.type !== 'formula') return p
    const text = formulaTextOf(p)
    if (text === null) return p
    const out = rewritePropertyReference(text, oldName, newName)
    if (!out.ok || out.replaced === 0) return p
    return { ...p, config: { ...p.config, formula: out.text } }
  })
}

/**
 * Rows a relation property on this row points at, for `rel`, `lookup` and
 * `rollup` (FN-084 to FN-086). Relations into another database resolve to
 * nothing here: their rows are not in this state, and the caller that loaded
 * both databases passes its own resolver instead.
 */
export function localRelations(
  state: Pick<DatabaseState, 'id' | 'properties' | 'rows'>,
  row: DatabaseRow,
): FormulaRelationResolver {
  const properties = active(state.properties)
  const rowsById = new Map(
    state.rows.filter((candidate) => candidate.deletedAt === null).map((r) => [r.id, r]),
  )
  return (relationName: string) => {
    const key = relationName.trim().toLowerCase()
    const relation = properties.find(
      (property) => property.type === 'relation' && property.name.trim().toLowerCase() === key,
    )
    if (!relation) return []
    const raw = row.values[relation.id]
    const ids = Array.isArray(raw) ? (raw as string[]) : []
    const related: FormulaRelatedRow[] = []
    for (const id of ids) {
      const target = rowsById.get(id)
      if (!target) continue
      related.push({
        id: target.id,
        title: target.title,
        value(name: string) {
          const wanted = name.trim().toLowerCase()
          const property = properties.find(
            (candidate) =>
              candidate.name.trim().toLowerCase() === wanted || candidate.id === name.trim(),
          )
          if (!property) return null
          return storedCellValue(target, property)
        },
      })
    }
    return related
  }
}

/** Computes every formula cell for the given rows (default: all active rows). */
export function computeFormulaTable(
  state: Pick<DatabaseState, 'id' | 'properties' | 'rows'>,
  rows: readonly DatabaseRow[],
  options: FormulaOptions = {},
  cache: ParseCache = new Map(),
): FormulaTable {
  const out: FormulaTable = new Map()
  const properties = active(state.properties)
  if (!properties.some((p) => p.type === 'formula')) return out
  for (const row of rows) {
    out.set(
      row.id,
      computeRowFormulas(
        {
          row,
          properties,
          now: options.now ?? Date.now(),
          timeZone: options.timeZone ?? 'UTC',
          weekStart: options.weekStart ?? 'monday',
          locale: options.locale,
          relations: options.relations ? options.relations(row) : localRelations(state, row),
        },
        cache,
      ),
    )
  }
  return out
}

/** Text a cell shows for one formula result: the value, or the error label. */
export function formulaCellText(cell: FormulaCell | undefined): string {
  if (!cell) return ''
  if (!cell.ok) return cell.error.label
  const v = cell.value
  if (v === null) return ''
  if (typeof v === 'object')
    return 'items' in v
      ? v.items.map((i) => formulaCellText({ ok: true, value: i })).join(', ')
      : v.start
  return String(v)
}
