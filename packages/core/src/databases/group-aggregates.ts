/**
 * Group header aggregates (DBS-147).
 *
 * A group header shows the same numbers a column footer would, over that group's rows only, so a
 * sum in a header and a sum in the footer mean the same thing: this module never computes a number
 * itself, it calls the aggregation library (DBS-050) the footer and rollups call. Rows are already
 * filtered and windowed by the query engine before they reach a group, which is what makes "over
 * the group's filtered rows" true rather than a promise.
 *
 * Two rules the spec pins and this keeps: the config is capped per view, and the "no value" group
 * gets no chips of its own (DBS-146 rule 2 keeps its count for the board notice instead).
 */
import { aggregate } from './aggregates'
import { aggregationsFor } from './aggregates'
import { cellValue } from './properties'
import {
  DATABASE_LIMITS,
  ROLLUP_AGGREGATIONS,
  type CellValue,
  type DatabaseRow,
  type DatabaseState,
  type RollupAggregation,
  type ViewConfig,
} from './types'

export interface GroupAggregateSpec {
  propertyId: string
  aggregation: RollupAggregation
}

export interface GroupAggregateChip {
  propertyId: string
  aggregation: RollupAggregation
  /** The computed value; null means empty, which is not zero (DBS-050). */
  value: CellValue
  /** Values skipped because they did not fit the property type, for the data-issue badge. */
  bad: number
  error?: string
}

export interface GroupAggregateRow {
  key: string | null
  chips: GroupAggregateChip[]
}

/** The specs a view actually asks for: live properties only, aggregations that fit them, capped. */
export function groupAggregateSpecs(
  state: DatabaseState,
  config: Pick<ViewConfig, 'groupAggregates'>,
): GroupAggregateSpec[] {
  const raw = config.groupAggregates ?? []
  const specs: GroupAggregateSpec[] = []
  for (const spec of raw) {
    const property = state.properties.find((p) => p.id === spec.propertyId)
    if (!property || property.deletedAt !== null) continue
    if (!(ROLLUP_AGGREGATIONS as readonly string[]).includes(spec.aggregation)) continue
    if (!aggregationsFor(property.type).includes(spec.aggregation)) continue
    if (specs.some((s) => s.propertyId === spec.propertyId && s.aggregation === spec.aggregation))
      continue
    if (specs.length >= DATABASE_LIMITS.groupAggregates) break
    specs.push({ propertyId: spec.propertyId, aggregation: spec.aggregation })
  }
  return specs
}

/**
 * Per-group chips for the specs a view asks for. `cells` supplies computed formula and rollup
 * values, exactly as the sort engine and the footers take them; without it a computed property
 * aggregates as empty rather than silently reading the stored (absent) cell.
 */
export function computeGroupAggregates(
  state: DatabaseState,
  groups: readonly { key: string | null; rowIds: readonly string[] }[],
  specs: readonly GroupAggregateSpec[],
  cells?: (rowId: string, propertyId: string) => CellValue | undefined,
): GroupAggregateRow[] {
  const byId = new Map(state.rows.map((row) => [row.id, row]))
  const out: GroupAggregateRow[] = []
  for (const group of groups) {
    // The "no value" group shows its count in the board notice, not aggregate chips (rule 4).
    if (group.key === null) {
      out.push({ key: null, chips: [] })
      continue
    }
    const rows: DatabaseRow[] = []
    for (const id of group.rowIds) {
      const row = byId.get(id)
      if (row && row.deletedAt === null) rows.push(row)
    }
    const chips: GroupAggregateChip[] = []
    for (const spec of specs) {
      const property = state.properties.find((p) => p.id === spec.propertyId)
      if (!property) continue
      const values = rows.map((row) =>
        property.type === 'formula' || property.type === 'rollup'
          ? (cells?.(row.id, property.id) ?? null)
          : cellValue(row, property),
      )
      const result = aggregate(spec.aggregation, values, { property, rows: rows.length })
      chips.push({
        propertyId: spec.propertyId,
        aggregation: spec.aggregation,
        value: result.value,
        bad: result.bad,
        ...(result.error === undefined ? {} : { error: result.error }),
      })
    }
    out.push({ key: group.key, chips })
  }
  return out
}
