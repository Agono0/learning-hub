/**
 * The write side of a database relation (DBS-120 rules 4 to 6).
 *
 * A relation cell holds target row ids (core `databases/relation`), so nothing here invents a
 * second shape: the reverse read projects the stored rows into the core helper, and a repair is
 * an ordinary cell write through {@link updateStoredDatabaseCell}, which is the same path the
 * grid, the forms and the automation executors use.
 *
 * The page-to-page pins in `page-relations` are a different concept (PGS-473) and are untouched.
 */
import {
  repairRelation,
  reverseRelations,
  type CellValue,
} from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { getStoredDatabase } from './databases'
import { updateStoredDatabaseCell } from './database-rows'

/** Which rows point at `targetRowId` through one relation property (rule 4). */
export function relationSourcesFor(
  input: { databaseId: string; workspaceId: string; propertyId: string; targetRowId: string },
  opts: { db?: LearningHubDB } = {},
): string[] {
  const db = opts.db ?? getDb()
  const state = getStoredDatabase(input.databaseId, input.workspaceId, db)
  return reverseRelations({
    rows: state.rows.map((row) => ({ id: row.id, value: row.values[input.propertyId] ?? null })),
    targetId: input.targetRowId,
  })
}

/**
 * Repair one dangling reference in a row's relation cell (rule 6): point it at `replacement`, or
 * drop it with null. Returns the cell's new value. Every other target keeps its order.
 */
export function repairStoredRelation(
  input: {
    databaseId: string
    workspaceId: string
    rowId: string
    propertyId: string
    danglingId: string
    replacement: string | null
  },
  opts: { db?: LearningHubDB } = {},
): string[] {
  const db = opts.db ?? getDb()
  const state = getStoredDatabase(input.databaseId, input.workspaceId, db)
  const row = state.rows.find((candidate) => candidate.id === input.rowId)
  if (!row) throw new Error('Row is unavailable')
  const property = state.properties.find((candidate) => candidate.id === input.propertyId)
  if (property?.type !== 'relation') throw new Error('That property is not a relation')
  const value: CellValue = row.values[input.propertyId] ?? null
  const repaired = repairRelation(value, input.danglingId, input.replacement)
  updateStoredDatabaseCell(
    input.databaseId,
    input.workspaceId,
    input.rowId,
    input.propertyId,
    repaired,
    db,
  )
  return repaired
}

/**
 * Write a relation cell (DBS-120 rule 5), refusing a target that is not a live row of the
 * database the property points at. The badge exists for references that broke after they were
 * made, never for ones a writer knowingly saved, so the picker's write goes through here and the
 * ordinary cell write underneath still runs the core value validation.
 */
export function setStoredRelation(
  input: {
    databaseId: string
    workspaceId: string
    rowId: string
    propertyId: string
    targetIds: readonly string[]
  },
  opts: { db?: LearningHubDB } = {},
): string[] {
  const db = opts.db ?? getDb()
  const state = getStoredDatabase(input.databaseId, input.workspaceId, db)
  const property = state.properties.find((candidate) => candidate.id === input.propertyId)
  if (property?.type !== 'relation') throw new Error('That property is not a relation')
  const relationId = property.config.relationId
  if (!relationId) throw new Error('That relation has no target database')
  const targets = getStoredDatabase(relationId, input.workspaceId, db)
  const live = new Set(targets.rows.filter((row) => row.deletedAt === null).map((row) => row.id))
  const missing = input.targetIds.filter((id) => !live.has(id))
  if (missing.length > 0) throw new Error(`not_a_live_row:${missing.join(',')}`)
  updateStoredDatabaseCell(
    input.databaseId,
    input.workspaceId,
    input.rowId,
    input.propertyId,
    [...input.targetIds],
    db,
  )
  return [...input.targetIds]
}
