/**
 * Rollup properties (DBS-021, DBS-121, DBS-150 to DBS-160).
 *
 * A rollup reads a property across the rows a relation points at and reduces it with one
 * aggregation from ./aggregates. Values are computed on read and never stored, so a rollup can
 * never disagree with the cells it summarizes. A rollup over zero rows is empty, not zero.
 */
import { scopedAggregate } from '../access/aggregate-scope'
import { aggregationsFor } from './aggregates'
import { relationTargets } from './relation'
import {
  DatabaseError,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
  type PropertyType,
} from './types'

/** The property type a rollup's result behaves as, which decides its operators and its sort. */
export function rollupResultType(property: DatabaseProperty): PropertyType {
  switch (property.config.aggregation) {
    case 'earliest':
    case 'latest':
      return 'date'
    case 'show_values':
      return 'text'
    default:
      return 'number'
  }
}

/** Cross-database reads a rollup needs. Missing entries resolve to dangling references. */
export interface RelatedLookup {
  row(databaseId: string, rowId: string): DatabaseRow | undefined
  property(databaseId: string, propertyId: string): DatabaseProperty | undefined
}

/** A lookup over one loaded database: self-relations and same-database relations resolve. */
export function localLookup(state: DatabaseState): RelatedLookup {
  const rows = new Map(state.rows.map((row) => [row.id, row]))
  const properties = new Map(state.properties.map((p) => [p.id, p]))
  return {
    row: (databaseId, rowId) => (databaseId === state.id ? rows.get(rowId) : undefined),
    property: (databaseId, propertyId) =>
      databaseId === state.id ? properties.get(propertyId) : undefined,
  }
}

/**
 * Refuses an aggregation the target property's type cannot compute (DBS-154 rule 1, DBS-160).
 * Write paths call this; loading a stored database does not, so a config saved before this rule
 * keeps loading and keeps computing as it does today instead of throwing on read.
 */
export function validateRollupAggregation(state: DatabaseState, property: DatabaseProperty): void {
  const { targetPropertyId, aggregation } = property.config
  if (!targetPropertyId || !aggregation) return
  const target = state.properties.find((p) => p.id === targetPropertyId && p.deletedAt === null)
  if (!target) return
  if (!aggregationsFor(target.type).includes(aggregation))
    throw new DatabaseError(
      'invalid_rollup',
      'This aggregation is not available for the target property type',
    )
}

/** Validates a rollup config against the database that holds it (DBS-021). */
export function validateRollup(state: DatabaseState, property: DatabaseProperty): void {
  const { relationId, targetPropertyId, aggregation } = property.config
  const relation = state.properties.find((p) => p.id === relationId && p.deletedAt === null)
  if (!relation || relation.type !== 'relation')
    throw new DatabaseError('invalid_rollup', 'A rollup needs a relation property')
  if (!aggregation) throw new DatabaseError('invalid_rollup', 'A rollup needs an aggregation')
  if (aggregation !== 'count_all' && !targetPropertyId)
    throw new DatabaseError('invalid_rollup', 'This aggregation needs a target property')
  if (targetPropertyId) {
    const target = state.properties.find((p) => p.id === targetPropertyId)
    if (target && target.deletedAt !== null)
      throw new DatabaseError('invalid_rollup', 'The target property is unavailable')
  }
}

export interface RollupTable {
  /** Computed values keyed `rowId:propertyId`, ready for filters, sorts and cells. */
  values: Map<string, CellValue>
  /** Cells whose aggregation failed; they render as an error, never as a value (DBS-061). */
  errors: Map<string, string>
  /**
   * Cells whose related rows include one this reader cannot open (PRM-036 rule 2). The value is the
   * reader's own, never the owner's, and the flag carries no count of what was withheld.
   */
  partials: Map<string, boolean>
}

/** What the reader may open. Absent means every row (an owner, a test, a local read). */
export interface RollupVisibility {
  canRead(rowId: string): boolean
}

function cellOf(row: DatabaseRow, property: DatabaseProperty | undefined): CellValue {
  if (!property) return null
  if (property.type === 'title') return row.title
  if (property.type === 'created_time') return row.createdAt
  if (property.type === 'edited_time') return row.updatedAt
  return row.values[property.id] ?? null
}

/** Computes every rollup cell for the given rows (default: all active rows). */
export function computeRollupTable(
  state: DatabaseState,
  rows: readonly DatabaseRow[],
  lookup: RelatedLookup = localLookup(state),
  visibility?: RollupVisibility,
): RollupTable {
  const values = new Map<string, CellValue>()
  const errors = new Map<string, string>()
  const partials = new Map<string, boolean>()
  const rollups = state.properties.filter((p) => p.type === 'rollup' && p.deletedAt === null)
  if (!rollups.length) return { values, errors, partials }
  const byId = new Map(state.properties.map((p) => [p.id, p]))
  for (const row of rows) {
    for (const rollup of rollups) {
      const relation = byId.get(rollup.config.relationId ?? '')
      const key = `${row.id}:${rollup.id}`
      if (!relation || relation.type !== 'relation') {
        errors.set(key, 'missing source')
        continue
      }
      const targetDatabase = relation.config.relationId ?? ''
      const ids = relationTargets(cellOf(row, relation))
      const related = ids
        .map((id) => lookup.row(targetDatabase, id))
        .filter((r): r is DatabaseRow => !!r && r.deletedAt === null)
      const target = rollup.config.targetPropertyId
        ? lookup.property(targetDatabase, rollup.config.targetPropertyId)
        : undefined
      // PRM-036: the aggregation runs over the rows this reader may open. A related row that is
      // withheld takes its value with it and marks the cell partial; its absence is never filled
      // with a zero or with the owner's number.
      const visible = visibility ? related.filter((r) => visibility.canRead(r.id)) : related
      // `count_all` counts references, including ones whose row was deleted (DBS-150 rule 1); a
      // reference to a row this reader cannot open is not one of their references.
      const visibleIds = visibility
        ? ids.filter((id) => {
            const row = lookup.row(targetDatabase, id)
            return !row || visibility.canRead(row.id)
          })
        : ids
      const cells = visible.map((r) => cellOf(r, target))
      const result = scopedAggregate({
        kind: rollup.config.aggregation ?? 'count_all',
        visibleValues: cells,
        visibleRows:
          rollup.config.aggregation === 'count_all' ? visibleIds.length : visible.length,
        hiddenReferences: visible.length !== related.length,
        property: target,
      })
      if (result.partial) partials.set(key, true)
      if (result.error) errors.set(key, result.error)
      else values.set(key, result.value)
    }
  }
  return { values, errors, partials }
}
