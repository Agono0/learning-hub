/**
 * DBS-312 storage: remembered import mappings, one per (database, signature).
 * Recall is a pure function in core; this file only reads, writes and clears.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  mappingSignature,
  recallMapping,
  rememberColumns,
  MAPPING_MEMORY_LIMIT,
  type MappingRecall,
  type RememberedColumn,
} from '@learning-hub/core/databases/index'
import type { DatabaseState } from '@learning-hub/core/databases/types'
import { getDb, type LearningHubDB } from '../client'
import { databaseImportMappings } from '../schema'
import { getStoredDatabase } from './databases'

/** Save (replace) the mapping used by a committed import. Called inside the import transaction. */
export function rememberImportMapping(
  handle: LearningHubDB,
  state: DatabaseState,
  header: string[],
  mapping: (string | null)[],
  now: number,
) {
  const columns = rememberColumns(state, header, mapping)
  if (!columns) return
  const signature = mappingSignature(header)
  handle
    .insert(databaseImportMappings)
    .values({
      databaseId: state.id,
      workspaceId: state.workspaceId,
      signature,
      columns,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [databaseImportMappings.databaseId, databaseImportMappings.signature],
      set: { columns, updatedAt: now },
    })
    .run()
  // Keep the newest few; drop the rest so the list in settings stays readable.
  const all = handle
    .select({ signature: databaseImportMappings.signature })
    .from(databaseImportMappings)
    .where(eq(databaseImportMappings.databaseId, state.id))
    .orderBy(desc(databaseImportMappings.updatedAt))
    .all()
  for (const old of all.slice(MAPPING_MEMORY_LIMIT))
    handle
      .delete(databaseImportMappings)
      .where(
        and(
          eq(databaseImportMappings.databaseId, state.id),
          eq(databaseImportMappings.signature, old.signature),
        ),
      )
      .run()
}

/** What the import step should do for a file with this header. */
export function recallStoredMapping(
  id: string,
  workspaceId: string,
  header: string[],
  db: LearningHubDB = getDb(),
): MappingRecall {
  const state = getStoredDatabase(id, workspaceId, db)
  const row = db
    .select()
    .from(databaseImportMappings)
    .where(
      and(
        eq(databaseImportMappings.databaseId, id),
        eq(databaseImportMappings.signature, mappingSignature(header)),
      ),
    )
    .get()
  return recallMapping(state, header, (row?.columns as RememberedColumn[] | undefined) ?? null)
}

export interface RememberedMappingSummary {
  signature: string
  columns: string[]
  mapped: number
  updatedAt: number
}

/** The list shown in import settings. */
export function listDatabaseImportMappings(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): RememberedMappingSummary[] {
  getStoredDatabase(id, workspaceId, db) // 404s for a database outside the workspace
  return db
    .select()
    .from(databaseImportMappings)
    .where(eq(databaseImportMappings.databaseId, id))
    .orderBy(desc(databaseImportMappings.updatedAt))
    .all()
    .map((r) => ({
      signature: r.signature,
      columns: r.columns.map((c) => c.column),
      mapped: r.columns.filter((c) => c.propertyId).length,
      updatedAt: r.updatedAt,
    }))
}

/** Forget one mapping, or all of them when no signature is given. Returns how many were removed. */
export function clearDatabaseImportMappings(
  id: string,
  workspaceId: string,
  signature?: string,
  db: LearningHubDB = getDb(),
): number {
  getStoredDatabase(id, workspaceId, db)
  const where = signature
    ? and(
        eq(databaseImportMappings.databaseId, id),
        eq(databaseImportMappings.signature, signature),
      )
    : eq(databaseImportMappings.databaseId, id)
  return db.delete(databaseImportMappings).where(where).run().changes
}
