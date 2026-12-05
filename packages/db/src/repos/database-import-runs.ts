import { and, desc, eq } from 'drizzle-orm'
import { newBlockId } from '@learning-hub/core/blocks/index'
import {
  DatabaseError,
  dbAssert,
  editedImportRows,
  rollbackStatus,
  type RollbackStatus,
} from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import { databaseImportRuns, databaseExportAudit, databaseProperties } from '../schema'
import { changeStoredProperty, getStoredDatabase } from './databases'
import { deleteStoredDatabaseRow } from './database-rows'
import { changeStoredPageTree } from './pages'

/** What an import created, written in the same transaction as the import itself. */
export function recordImportRun(
  handle: LearningHubDB,
  run: {
    databaseId: string
    workspaceId: string
    source: 'csv' | 'json' | 'trello' | 'markdown'
    createdDatabase: boolean
    rowIds: string[]
    propertyIds: string[]
    options: { propertyId: string; optionId: string }[]
    stamp: number
  },
): string {
  const id = newBlockId()
  handle
    .insert(databaseImportRuns)
    .values({ id, ...run, createdAt: Date.now() })
    .run()
  return id
}

/** Runs for one database, newest first, each with whether rollback is still offered. */
export function listImportRuns(
  databaseId: string,
  workspaceId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
) {
  return db
    .select()
    .from(databaseImportRuns)
    .where(
      and(
        eq(databaseImportRuns.databaseId, databaseId),
        eq(databaseImportRuns.workspaceId, workspaceId),
      ),
    )
    .orderBy(desc(databaseImportRuns.createdAt))
    .all()
    .map((r) => ({
      id: r.id,
      source: r.source,
      createdDatabase: r.createdDatabase,
      rows: r.rowIds.length,
      createdAt: r.createdAt,
      rolledBackAt: r.rolledBackAt,
      status: rollbackStatus(r, now) as RollbackStatus,
    }))
}

export type ImportRollbackResult =
  | { rolledBack: true; removedRows: number; keptEditedRowIds: string[] }
  | { rolledBack: false; editedRowIds: string[] }

/**
 * Undo one import (DBS-314). Rows go to trash, created properties are trashed,
 * created select options are removed, and an import that created its whole
 * database trashes that database. Refuses with the edited row ids when any
 * imported row changed after the import; `skipEdited` rolls back the rest and
 * keeps the edited rows, their properties and options.
 */
export function rollbackImportRun(
  workspaceId: string,
  runId: string,
  options: { skipEdited?: boolean; now?: number } = {},
  db: LearningHubDB = getDb(),
): ImportRollbackResult {
  const now = options.now ?? Date.now()
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const run = handle
      .select()
      .from(databaseImportRuns)
      .where(and(eq(databaseImportRuns.id, runId), eq(databaseImportRuns.workspaceId, workspaceId)))
      .get()
    if (!run) throw new DatabaseError('not_found', 'Import run not found')
    const status = rollbackStatus(run, now)
    dbAssert(status !== 'rolled_back', 'already_rolled_back', 'This import was already undone')
    dbAssert(status !== 'expired', 'rollback_expired', 'Undo is offered for 7 days after an import')
    const state = getStoredDatabase(run.databaseId, workspaceId, handle)
    const imported = new Set(run.rowIds)
    const edited = editedImportRows(
      run,
      state.rows.filter((r) => imported.has(r.id)),
    )
    if (edited.length && !options.skipEdited) return { rolledBack: false, editedRowIds: edited }
    const skip = new Set(edited)
    const live = state.rows.filter((r) => imported.has(r.id) && r.deletedAt === null)
    let removed = 0
    if (run.createdDatabase && !edited.length) {
      // The whole database came from this import: trash it, rows go with it.
      changeStoredPageTree(state.pageId, workspaceId, { kind: 'trash' }, handle)
      removed = live.length
    } else {
      for (const row of live) {
        if (skip.has(row.id)) continue
        deleteStoredDatabaseRow(run.databaseId, workspaceId, row.id, true, handle)
        removed++
      }
      if (!edited.length) {
        const byProperty = new Map<string, Set<string>>()
        for (const o of run.options)
          byProperty.set(o.propertyId, (byProperty.get(o.propertyId) ?? new Set()).add(o.optionId))
        for (const p of state.properties) {
          const drop = byProperty.get(p.id)
          if (!drop || !p.config.options) continue
          handle
            .update(databaseProperties)
            .set({
              config: { ...p.config, options: p.config.options.filter((o) => !drop.has(o.id)) },
            })
            .where(eq(databaseProperties.id, p.id))
            .run()
        }
        for (const propertyId of run.propertyIds)
          if (state.properties.some((p) => p.id === propertyId && p.deletedAt === null))
            changeStoredProperty(
              run.databaseId,
              workspaceId,
              { action: 'trash', id: propertyId },
              handle,
            )
      }
    }
    handle
      .update(databaseImportRuns)
      .set({ rolledBackAt: now })
      .where(eq(databaseImportRuns.id, runId))
      .run()
    return { rolledBack: true, removedRows: removed, keptEditedRowIds: edited }
  }, db)
}

/** One audit row per export (DBS-177 rule 3). */
export function recordExportAudit(
  entry: {
    databaseId: string
    workspaceId: string
    format: 'csv' | 'markdown' | 'json'
    rowCount: number
  },
  db: LearningHubDB = getDb(),
) {
  db.insert(databaseExportAudit)
    .values({ id: newBlockId(), ...entry, createdAt: Date.now() })
    .run()
}

export function listExportAudit(
  databaseId: string,
  workspaceId: string,
  limit = 100,
  db: LearningHubDB = getDb(),
) {
  return db
    .select()
    .from(databaseExportAudit)
    .where(
      and(
        eq(databaseExportAudit.databaseId, databaseId),
        eq(databaseExportAudit.workspaceId, workspaceId),
      ),
    )
    .orderBy(desc(databaseExportAudit.createdAt))
    .limit(Math.min(Math.max(limit, 1), 500))
    .all()
}
