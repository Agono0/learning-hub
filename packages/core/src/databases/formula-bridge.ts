/**
 * Connects the pure formula engine (./formula) to database state.
 *
 * Formula values are computed on read and never stored per row. Saving a
 * property refuses a formula loop, and renaming a property rewrites formulas
 * that reference it (DBS-060, DBS-062).
 */
import {
  computeRowFormulas,
  detectCycles,
  formulaTextOf,
  parseFormula,
  resolveReference,
  rewritePropertyReference,
  type FormulaCell,
  type ParseCache,
} from './formula/index'
import { relationTargets } from './relation'
import { DatabaseError, type DatabaseProperty, type DatabaseRow, type DatabaseState } from './types'

export type FormulaTable = Map<string, Record<string, FormulaCell>>

export interface FormulaOptions {
  now?: number
  timeZone?: string
  weekStart?: 'monday' | 'sunday' | 'saturday'
  locale?: string
  /**
   * Which rows this reader may open (PRM-036 rule 3). A formula that reads a relation pointing at a
   * row the reader cannot open is an error state, never a value computed with that row missing:
   * substituting `null` would make the cell read as zero, and zero is a number somebody plans on.
   */
  canRead?: (rowId: string) => boolean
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

/** The error cell a formula takes when one of its inputs is a row this reader cannot open. */
function restrictedCell(): FormulaCell {
  return {
    ok: false,
    error: {
      code: 'restricted_input',
      message: 'This formula reads rows you cannot open',
      label: 'Restricted input',
      line: 1,
      column: 1,
      index: 0,
    },
  }
}

/**
 * The formula properties of this row whose inputs include a hidden row. A relation property is the
 * only way a formula reaches another row, so a reference to one is checked against the reader's
 * visibility of its targets.
 */
function restrictedFormulas(
  row: DatabaseRow,
  properties: readonly DatabaseProperty[],
  canRead: (rowId: string) => boolean,
): Set<string> {
  const out = new Set<string>()
  for (const property of properties) {
    if (property.type !== 'formula') continue
    const text = formulaTextOf(property)
    if (!text) continue
    const parsed = parseFormula(text)
    if (!parsed.ok) continue
    for (const name of parsed.formula.references) {
      const target = resolveReference(properties, name)
      if (!target || target.type !== 'relation') continue
      const ids = relationTargets(row.values[target.id] ?? null)
      if (ids.some((id) => !canRead(id))) {
        out.add(property.id)
        break
      }
    }
  }
  return out
}

/** Computes every formula cell for the given rows (default: all active rows). */
export function computeFormulaTable(
  state: Pick<DatabaseState, 'properties'>,
  rows: readonly DatabaseRow[],
  options: FormulaOptions = {},
  cache: ParseCache = new Map(),
): FormulaTable {
  const out: FormulaTable = new Map()
  const properties = active(state.properties)
  if (!properties.some((p) => p.type === 'formula')) return out
  for (const row of rows) {
    const computed = computeRowFormulas(
      {
        row,
        properties,
        now: options.now ?? Date.now(),
        timeZone: options.timeZone ?? 'UTC',
        weekStart: options.weekStart ?? 'monday',
        locale: options.locale,
      },
      cache,
    )
    if (options.canRead) {
      const restricted = restrictedFormulas(row, properties, options.canRead)
      for (const id of restricted) computed[id] = restrictedCell()
    }
    out.set(row.id, computed)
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
