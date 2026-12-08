import { and, desc, eq, isNull } from 'drizzle-orm'
import { newBlockId } from '@learning-hub/core/blocks/index'
import {
  convertProperty,
  planConversion,
  undoConversion,
  type ConversionPlan,
  type ConversionUndo,
} from '@learning-hub/core/databases/convert'
import {
  validateDatabase,
  type CellValue,
  type DatabaseState,
  type PropertyType,
} from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { assertScopeHeld, scopeHeld } from './scope-guard'
import { databaseProperties, databaseValues, dbPropertyConversions } from '../schema'
import { withTransaction } from '../transaction'
import { assertDatabaseEditable, assertStructureOpen, getStoredDatabase } from './databases'

/**
 * Changing a property's type for a stored database (DBS-064).
 *
 * A conversion is not an ordinary property change: the property and every cell it rewrites have to
 * land together, and the ordinary write path (`mutateStoredDatabase`) writes properties and views but
 * never row values. So this file writes the conversion itself, inside one transaction: the converted
 * property row, every changed cell, and the rule's undo entry.
 *
 * Every decision is `@learning-hub/core/databases/convert`: the plan is read before anything is
 * written, a lossy conversion waits for a confirmation, and the undo restores the property and its
 * cells or refuses when a later edit would be overwritten.
 */
export function planStoredConversion(
  input: { databaseId: string; workspaceId: string; propertyId: string; toType: PropertyType },
  db: LearningHubDB = getDb(),
): ConversionPlan {
  return planConversion(
    getStoredDatabase(input.databaseId, input.workspaceId, db),
    input.propertyId,
    input.toType,
  )
}

/** Writes one cell, or removes it when the converted value is empty. */
function writeCell(
  handle: LearningHubDB,
  rowId: string,
  propertyId: string,
  value: CellValue,
): void {
  if (value === null) {
    handle
      .delete(databaseValues)
      .where(and(eq(databaseValues.rowId, rowId), eq(databaseValues.propertyId, propertyId)))
      .run()
    return
  }
  handle
    .insert(databaseValues)
    .values({ rowId, propertyId, value })
    .onConflictDoUpdate({
      target: [databaseValues.rowId, databaseValues.propertyId],
      set: { value },
    })
    .run()
}

/** Writes the converted property and every cell the conversion changed, in the caller's transaction. */
function writeConversion(
  handle: LearningHubDB,
  databaseId: string,
  state: DatabaseState,
  undo: ConversionUndo,
): void {
  const property = state.properties.find((p) => p.id === undo.propertyId)
  if (property) {
    // Same shape as the property write in databases.ts: the id alone is the conflict target.
    assertScopeHeld(handle, {
      table: databaseProperties,
      tableName: 'database_properties',
      key: eq(databaseProperties.id, property.id),
      column: databaseProperties.databaseId,
      expected: databaseId,
    })
    handle
      .insert(databaseProperties)
      .values({ ...property, databaseId })
      .onConflictDoUpdate({
        target: databaseProperties.id,
        set: property,
        setWhere: scopeHeld(databaseProperties.databaseId, databaseId),
      })
      .run()
  }
  for (const [rowId, entry] of Object.entries(undo.rows))
    writeCell(handle, rowId, undo.propertyId, entry.after)
}

export function applyStoredConversion(
  input: {
    databaseId: string
    workspaceId: string
    propertyId: string
    toType: PropertyType
    now: number
    confirmLoss?: boolean
  },
  db: LearningHubDB = getDb(),
): { undo: ConversionUndo } {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const before = getStoredDatabase(input.databaseId, input.workspaceId, handle)
    assertDatabaseEditable(before, handle)
    // A type change is a structure change, so a locked structure refuses it (DBS-090).
    assertStructureOpen(input.databaseId, input.workspaceId, handle)
    const result = convertProperty(before, input.propertyId, input.toType, {
      now: input.now,
      confirmLoss: input.confirmLoss,
    })
    validateDatabase(result.state)
    writeConversion(handle, input.databaseId, result.state, result.undo)
    handle
      .insert(dbPropertyConversions)
      .values({
        id: newBlockId(),
        workspaceId: input.workspaceId,
        databaseId: input.databaseId,
        propertyId: result.undo.propertyId,
        fromType: result.undo.from,
        toType: result.undo.to,
        undo: result.undo,
        at: input.now,
      })
      .run()
    return { undo: result.undo }
  }, db)
}

/** The newest conversion an author may still undo. */
export function latestStoredConversion(
  databaseId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): { id: string; undo: ConversionUndo } | null {
  const row = db
    .select()
    .from(dbPropertyConversions)
    .where(
      and(
        eq(dbPropertyConversions.workspaceId, workspaceId),
        eq(dbPropertyConversions.databaseId, databaseId),
        isNull(dbPropertyConversions.undoneAt),
      ),
    )
    .orderBy(desc(dbPropertyConversions.at))
    .limit(1)
    .get()
  return row ? { id: row.id, undo: row.undo } : null
}

export function undoStoredConversion(
  input: { databaseId: string; workspaceId: string; conversionId?: string; now: number },
  db: LearningHubDB = getDb(),
): { undone: string } | null {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const found = input.conversionId
      ? handle
          .select()
          .from(dbPropertyConversions)
          .where(
            and(
              eq(dbPropertyConversions.workspaceId, input.workspaceId),
              eq(dbPropertyConversions.id, input.conversionId),
              isNull(dbPropertyConversions.undoneAt),
            ),
          )
          .get()
      : latestStoredConversion(input.databaseId, input.workspaceId, handle)
    if (!found) return null
    const { id, undo } = found
    const before = getStoredDatabase(input.databaseId, input.workspaceId, handle)
    assertDatabaseEditable(before, handle)
    assertStructureOpen(input.databaseId, input.workspaceId, handle)
    const restored = undoConversion(before, undo, input.now)
    validateDatabase(restored)
    const property = restored.properties.find((p) => p.id === undo.propertyId)
    if (property) {
      assertScopeHeld(handle, {
        table: databaseProperties,
        tableName: 'database_properties',
        key: eq(databaseProperties.id, property.id),
        column: databaseProperties.databaseId,
        expected: input.databaseId,
      })
      handle
        .insert(databaseProperties)
        .values({ ...property, databaseId: input.databaseId })
        .onConflictDoUpdate({
          target: databaseProperties.id,
          set: property,
          setWhere: scopeHeld(databaseProperties.databaseId, input.databaseId),
        })
        .run()
    }
    for (const [rowId, entry] of Object.entries(undo.rows))
      writeCell(handle, rowId, undo.propertyId, entry.before.present ? entry.before.value : null)
    handle
      .update(dbPropertyConversions)
      .set({ undoneAt: input.now })
      .where(eq(dbPropertyConversions.id, id))
      .run()
    return { undone: id }
  }, db)
}
