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
  rewritePropertyReference,
  type FormulaCell,
  type ParseCache,
} from './formula/index'
import { DatabaseError, type DatabaseProperty, type DatabaseRow, type DatabaseState } from './types'

export type FormulaTable = Map<string, Record<string, FormulaCell>>

export interface FormulaOptions {
  now?: number
  timeZone?: string
  weekStart?: 'monday' | 'sunday' | 'saturday'
  locale?: string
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
