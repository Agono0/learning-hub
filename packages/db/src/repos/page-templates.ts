/**
 * Saved page templates (spec 04 PGS-006, PGS-123). The rules live in
 * `core/templates/variables.ts`; this stores and reads the record.
 */
import { and, desc, eq } from 'drizzle-orm'
import type { TemplateVariable } from '@learning-hub/core/templates/variables'
import { getDb, type LearningHubDB } from '../index'
import { pageTemplates } from '../schema'

export interface PageTemplate {
  id: string
  workspaceId: string
  title: string
  category: string
  body: string
  variables: TemplateVariable[]
  version: number
  builtIn: boolean
  createdAt: number
  updatedAt: number
}

const VARIABLE_TYPES = new Set(['text', 'date', 'number', 'person', 'page'])

/**
 * The stored variables, keeping only a name and a type the form knows. A row written by an older
 * version, or by hand, must not hand the form a type it cannot render.
 */
function toVariables(raw: unknown): TemplateVariable[] {
  if (!Array.isArray(raw)) return []
  const out: TemplateVariable[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    if (typeof record.name !== 'string' || typeof record.type !== 'string') continue
    if (!VARIABLE_TYPES.has(record.type)) continue
    out.push({
      name: record.name,
      type: record.type as TemplateVariable['type'],
      ...(typeof record.default === 'string' ? { default: record.default } : {}),
      ...(typeof record.prompt === 'string' ? { prompt: record.prompt } : {}),
      ...(typeof record.required === 'boolean' ? { required: record.required } : {}),
    })
  }
  return out
}

const toTemplate = (row: typeof pageTemplates.$inferSelect): PageTemplate => ({
  id: row.id,
  workspaceId: row.workspaceId,
  title: row.title,
  category: row.category,
  body: row.body,
  variables: toVariables(row.variables),
  version: row.version,
  builtIn: row.builtIn,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

export function listPageTemplates(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): PageTemplate[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(pageTemplates)
    .where(eq(pageTemplates.workspaceId, workspaceId))
    .orderBy(desc(pageTemplates.createdAt))
    .all()
    .map(toTemplate)
}

export function getPageTemplate(
  id: string,
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): PageTemplate | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(pageTemplates)
    .where(and(eq(pageTemplates.id, id), eq(pageTemplates.workspaceId, workspaceId)))
    .get()
  return row ? toTemplate(row) : null
}

export function savePageTemplate(
  input: {
    id: string
    workspaceId: string
    title: string
    category?: string
    body: string
    variables?: PageTemplate['variables']
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): PageTemplate {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const existing = getPageTemplate(input.id, input.workspaceId, { db })
  const record = {
    id: input.id,
    workspaceId: input.workspaceId,
    title: input.title,
    category: input.category ?? existing?.category ?? 'general',
    body: input.body,
    variables: input.variables ?? existing?.variables ?? [],
    version: (existing?.version ?? 0) + 1,
    builtIn: false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
  db.insert(pageTemplates)
    .values(record)
    .onConflictDoUpdate({
      target: pageTemplates.id,
      set: {
        title: record.title,
        category: record.category,
        body: record.body,
        variables: record.variables,
        version: record.version,
        updatedAt: record.updatedAt,
      },
    })
    .run()
  return record
}

/**
 * Delete every template an import created, by the id prefix that import used. Undo for a pack is one
 * step because the import run id is part of every id it wrote.
 */
export function deletePageTemplatesWithPrefix(
  prefix: string,
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): number {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ id: pageTemplates.id })
    .from(pageTemplates)
    .where(eq(pageTemplates.workspaceId, workspaceId))
    .all()
    .filter((row) => row.id.startsWith(prefix))
  for (const row of rows) deletePageTemplate(row.id, workspaceId, { db })
  return rows.length
}

export function deletePageTemplate(
  id: string,
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const existing = getPageTemplate(id, workspaceId, { db })
  if (!existing) return false
  db.delete(pageTemplates)
    .where(and(eq(pageTemplates.id, id), eq(pageTemplates.workspaceId, workspaceId)))
    .run()
  return true
}
