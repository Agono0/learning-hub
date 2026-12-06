import { and, asc, desc, eq } from 'drizzle-orm'
import { textToRuns } from '@learning-hub/core/blocks/text'
import { createStoredDatabaseRow } from './database-rows'
import { insertPageBlock } from './blocks'
import { newBlockId } from '@learning-hub/core/blocks/index'
import { between } from '@learning-hub/core/blocks/order'
import {
  TEMPLATE_SCHEMA_VERSION,
  migrateTemplatePayload,
  templatePayloadOf,
  validateTemplatePayload,
  type CellValue,
  type DatabaseTemplate,
  type DatabaseTemplatePayload,
  type RowTemplate,
  type TemplateBlock,
} from '@learning-hub/core/databases/index'
import { DatabaseError } from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { databaseTemplates, rowTemplates } from '../schema'
import { withTransaction } from '../transaction'
import { getStoredDatabase } from './databases'

/**
 * Database templates and row templates (spec 03.19, DBS-075 to DBS-084).
 *
 * The core module owns what a template may contain and what applying one does;
 * this repo owns storage. Two things it must not do: keep a live link between a
 * template and the database it came from (DBS-082 rule 1), and copy instance
 * state into a payload (DBS-075 rule 2), which `validateTemplatePayload` refuses.
 */

type StoredTemplateRow = typeof databaseTemplates.$inferSelect
type StoredRowTemplateRow = typeof rowTemplates.$inferSelect

function toTemplate(row: StoredTemplateRow): DatabaseTemplate {
  const payload = migrateTemplatePayload(row.payloadJson as DatabaseTemplatePayload)
  const template: DatabaseTemplate = {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    payload,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
  }
  if (row.description !== null) template.description = row.description
  if (row.icon !== null) template.icon = row.icon
  return template
}

function toRowTemplate(row: StoredRowTemplateRow): RowTemplate {
  return {
    id: row.id,
    databaseId: row.databaseId,
    name: row.name,
    values: (row.valuesJson ?? {}) as Record<string, CellValue>,
    body: (row.bodyJson ?? []) as TemplateBlock[],
    isDefault: row.isDefault,
    position: row.position,
  }
}

export function listStoredDatabaseTemplates(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): DatabaseTemplate[] {
  return db
    .select()
    .from(databaseTemplates)
    .where(eq(databaseTemplates.workspaceId, workspaceId))
    .orderBy(desc(databaseTemplates.createdAt))
    .all()
    .map(toTemplate)
}

export function getStoredDatabaseTemplate(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): DatabaseTemplate | null {
  const row = db
    .select()
    .from(databaseTemplates)
    .where(and(eq(databaseTemplates.id, id), eq(databaseTemplates.workspaceId, workspaceId)))
    .get()
  return row ? toTemplate(row) : null
}

export function createStoredDatabaseTemplate(
  input: {
    workspaceId: string
    name: string
    description?: string
    icon?: string
    payload: DatabaseTemplatePayload
    createdBy: string
  },
  db: LearningHubDB = getDb(),
): DatabaseTemplate {
  validateTemplatePayload(input.payload as unknown as Record<string, unknown>)
  const name = input.name.trim()
  if (!name) throw new DatabaseError('invalid_template', 'A template needs a name')
  const id = newBlockId()
  const now = Date.now()
  db.insert(databaseTemplates)
    .values({
      id,
      workspaceId: input.workspaceId,
      name,
      description: input.description ?? null,
      icon: input.icon ?? null,
      payloadJson: input.payload,
      schemaVersion: input.payload.version,
      createdBy: input.createdBy,
      createdAt: now,
      updatedAt: now,
    })
    .run()
  return {
    id,
    workspaceId: input.workspaceId,
    name,
    ...(input.description ? { description: input.description } : {}),
    ...(input.icon ? { icon: input.icon } : {}),
    payload: input.payload,
    createdBy: input.createdBy,
    createdAt: now,
  }
}

/** Snapshots a database into a new template (DBS-075 rule 5). */
export function createTemplateFromDatabase(
  databaseId: string,
  workspaceId: string,
  input: {
    name: string
    description?: string
    icon?: string
    includeStarterRows?: boolean
    createdBy: string
  },
  db: LearningHubDB = getDb(),
): DatabaseTemplate {
  const state = getStoredDatabase(databaseId, workspaceId, db)
  const payload = templatePayloadOf(state, {
    includeStarterRows: input.includeStarterRows === true,
  })
  return createStoredDatabaseTemplate(
    {
      workspaceId,
      name: input.name,
      ...(input.description ? { description: input.description } : {}),
      ...(input.icon ? { icon: input.icon } : {}),
      payload,
      createdBy: input.createdBy,
    },
    db,
  )
}

/**
 * Edits a template (DBS-082 rule 1). The payload becomes the template's next
 * version; databases created from it are not touched, which is why this writes
 * only the template row.
 */
export function updateStoredDatabaseTemplate(
  id: string,
  workspaceId: string,
  patch: {
    name?: string
    description?: string | null
    icon?: string | null
    payload?: DatabaseTemplatePayload
  },
  db: LearningHubDB = getDb(),
): DatabaseTemplate | null {
  const existing = getStoredDatabaseTemplate(id, workspaceId, db)
  if (!existing) return null
  const payload = patch.payload ? migrateTemplatePayload(patch.payload) : existing.payload
  validateTemplatePayload(payload as unknown as Record<string, unknown>)
  const name = patch.name?.trim() ?? existing.name
  if (!name) throw new DatabaseError('invalid_template', 'A template needs a name')
  db.update(databaseTemplates)
    .set({
      name,
      description:
        patch.description === undefined ? (existing.description ?? null) : patch.description,
      icon: patch.icon === undefined ? (existing.icon ?? null) : patch.icon,
      payloadJson: payload,
      schemaVersion: payload.version ?? TEMPLATE_SCHEMA_VERSION,
      updatedAt: Date.now(),
    })
    .where(and(eq(databaseTemplates.id, id), eq(databaseTemplates.workspaceId, workspaceId)))
    .run()
  return getStoredDatabaseTemplate(id, workspaceId, db)
}

export function deleteStoredDatabaseTemplate(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): boolean {
  const existing = getStoredDatabaseTemplate(id, workspaceId, db)
  if (!existing) return false
  db.delete(databaseTemplates)
    .where(and(eq(databaseTemplates.id, id), eq(databaseTemplates.workspaceId, workspaceId)))
    .run()
  return true
}

export function listStoredRowTemplates(
  databaseId: string,
  db: LearningHubDB = getDb(),
): RowTemplate[] {
  return db
    .select()
    .from(rowTemplates)
    .where(eq(rowTemplates.databaseId, databaseId))
    .orderBy(asc(rowTemplates.position))
    .all()
    .map(toRowTemplate)
}

export function getStoredRowTemplate(
  id: string,
  databaseId: string,
  db: LearningHubDB = getDb(),
): RowTemplate | null {
  const row = db
    .select()
    .from(rowTemplates)
    .where(and(eq(rowTemplates.id, id), eq(rowTemplates.databaseId, databaseId)))
    .get()
  return row ? toRowTemplate(row) : null
}

export function createStoredRowTemplate(
  databaseId: string,
  input: {
    name: string
    values?: Record<string, CellValue>
    body?: TemplateBlock[]
    isDefault?: boolean
  },
  _db: LearningHubDB = getDb(),
): RowTemplate {
  const name = input.name.trim()
  if (!name) throw new DatabaseError('invalid_template', 'A row template needs a name')
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const siblings = listStoredRowTemplates(databaseId, handle)
    const last = siblings.at(-1)?.position ?? null
    const id = newBlockId()
    const now = Date.now()
    const isDefault = input.isDefault === true || siblings.length === 0
    if (isDefault) clearDefaults(databaseId, handle)
    handle
      .insert(rowTemplates)
      .values({
        id,
        databaseId,
        name,
        valuesJson: input.values ?? {},
        bodyJson: input.body ?? [],
        isDefault,
        position: between(last, null),
        createdAt: now,
        updatedAt: now,
      })
      .run()
    return {
      id,
      databaseId,
      name,
      values: input.values ?? {},
      body: input.body ?? [],
      isDefault,
      position: between(last, null),
    }
  })
}

export function updateStoredRowTemplate(
  id: string,
  databaseId: string,
  patch: {
    name?: string
    values?: Record<string, CellValue>
    body?: TemplateBlock[]
    isDefault?: boolean
    position?: string
  },
  db: LearningHubDB = getDb(),
): RowTemplate | null {
  const existing = getStoredRowTemplate(id, databaseId, db)
  if (!existing) return null
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    if (patch.isDefault === true) clearDefaults(databaseId, handle, id)
    handle
      .update(rowTemplates)
      .set({
        name: patch.name?.trim() ?? existing.name,
        valuesJson: patch.values ?? existing.values,
        bodyJson: patch.body ?? existing.body,
        isDefault: patch.isDefault ?? existing.isDefault,
        position: patch.position ?? existing.position,
        updatedAt: Date.now(),
      })
      .where(and(eq(rowTemplates.id, id), eq(rowTemplates.databaseId, databaseId)))
      .run()
    return getStoredRowTemplate(id, databaseId, handle)
  })
}

export function deleteStoredRowTemplate(
  id: string,
  databaseId: string,
  db: LearningHubDB = getDb(),
): boolean {
  const existing = getStoredRowTemplate(id, databaseId, db)
  if (!existing) return false
  // Rows created from the template keep their values (DBS-076 rule 5): no row
  // points at a template, so deleting one touches only this row.
  db.delete(rowTemplates)
    .where(and(eq(rowTemplates.id, id), eq(rowTemplates.databaseId, databaseId)))
    .run()
  return true
}

/** One default per database (DBS-077 rule 1); the partial unique index backs this. */
function clearDefaults(databaseId: string, db: LearningHubDB, exceptId?: string): void {
  db.update(rowTemplates)
    .set({ isDefault: false })
    .where(eq(rowTemplates.databaseId, databaseId))
    .run()
  if (exceptId) {
    db.update(rowTemplates).set({ isDefault: true }).where(eq(rowTemplates.id, exceptId)).run()
  }
}

/** Create a templated row and its body atomically after checking the database workspace. */
export function createStoredRowFromTemplate(
  databaseId: string,
  workspaceId: string,
  templateId: string,
  input: Parameters<typeof createStoredDatabaseRow>[2],
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    getStoredDatabase(databaseId, workspaceId, handle)
    const template = getStoredRowTemplate(templateId, databaseId, handle)
    if (!template) throw new DatabaseError('invalid_template', 'Row template is unavailable')
    const row = createStoredDatabaseRow(
      databaseId,
      workspaceId,
      { ...input, values: { ...template.values, ...input.values } },
      handle,
    )
    const insert = (blocks: readonly TemplateBlock[], parentId: string | null = null) => {
      for (const block of blocks) {
        const id = newBlockId()
        insertPageBlock(
          {
            id,
            pageId: row.pageId,
            parentId,
            type: block.type,
            props: block.props ?? {},
            text:
              typeof block.text === 'string'
                ? textToRuns(block.text)
                : Array.isArray(block.text)
                  ? (block.text as ReturnType<typeof textToRuns>)
                  : [],
          },
          { db: handle },
        )
        if (Array.isArray(block.children)) insert(block.children as TemplateBlock[], id)
      }
    }
    insert(template.body)
    return row
  }, db)
}
