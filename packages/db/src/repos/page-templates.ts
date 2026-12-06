/**
 * Saved page templates (spec 04 PGS-006, PGS-123). The rules live in
 * `core/templates/variables.ts`; this stores and reads the record.
 */
import { and, desc, eq, lt } from 'drizzle-orm'
import type { TemplateVariable } from '@learning-hub/core/templates/variables'
import { getDb, type LearningHubDB } from '../client'
import { assertScopeHeld, scopeHeld } from './scope-guard'
import { pageTemplates, pageTemplateVersions } from '../schema'
import { withTransaction } from '../transaction'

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

/** Earlier bodies stay restorable for 30 days (PGS-264 rule 1). */
export const TEMPLATE_VERSION_RETENTION_MS = 30 * 24 * 60 * 60 * 1000

export interface PageTemplateVersion {
  templateId: string
  version: number
  title: string
  body: string
  variables: TemplateVariable[]
  createdAt: number
}

/** Earlier versions of a template, newest first. The live row is the current version and is not listed. */
export function listPageTemplateVersions(
  templateId: string,
  workspaceId: string,
  opts: { db?: LearningHubDB; now?: number } = {},
): PageTemplateVersion[] {
  const db = opts.db ?? getDb()
  const cutoff = (opts.now ?? Date.now()) - TEMPLATE_VERSION_RETENTION_MS
  return db
    .select()
    .from(pageTemplateVersions)
    .where(
      and(
        eq(pageTemplateVersions.templateId, templateId),
        eq(pageTemplateVersions.workspaceId, workspaceId),
      ),
    )
    .orderBy(desc(pageTemplateVersions.version))
    .all()
    .filter((row) => row.createdAt >= cutoff)
    .map((row) => ({
      templateId: row.templateId,
      version: row.version,
      title: row.title,
      body: row.body,
      variables: toVariables(row.variables),
      createdAt: row.createdAt,
    }))
}

/**
 * Restore an earlier version as a NEW version whose body equals the old one (PGS-264 rule 5). The
 * current body is kept as a version row by the save, so a restore can itself be undone. Null when the
 * template or the version is gone (pruned or never existed).
 */
export function restorePageTemplateVersion(
  templateId: string,
  workspaceId: string,
  version: number,
  opts: { db?: LearningHubDB; now?: number } = {},
): PageTemplate | null {
  const db = opts.db ?? getDb()
  const old = listPageTemplateVersions(templateId, workspaceId, opts).find(
    (v) => v.version === version,
  )
  const current = getPageTemplate(templateId, workspaceId, { db })
  if (!old || !current || current.builtIn) return null
  return savePageTemplate(
    {
      id: templateId,
      workspaceId,
      title: old.title,
      category: current.category,
      body: old.body,
      variables: old.variables,
    },
    opts,
  )
}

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
  withTransaction((tx) => {
    // The body this edit replaces becomes a version row, keyed by the version it had (PGS-264 rule 1).
    if (existing) {
      tx.insert(pageTemplateVersions)
        .values({
          templateId: existing.id,
          workspaceId: existing.workspaceId,
          version: existing.version,
          title: existing.title,
          body: existing.body,
          variables: existing.variables,
          // Stamped when it was replaced, so the 30 days run from the edit, not from the old save.
          createdAt: now,
        })
        .onConflictDoNothing()
        .run()
      tx.delete(pageTemplateVersions)
        .where(
          and(
            eq(pageTemplateVersions.templateId, existing.id),
            lt(pageTemplateVersions.createdAt, now - TEMPLATE_VERSION_RETENTION_MS),
          ),
        )
        .run()
    }
    // Keyed on the template id alone: a template id from another workspace would have its title,
    // body and version rewritten by this save.
    assertScopeHeld(tx as unknown as LearningHubDB, {
      table: pageTemplates,
      tableName: 'page_templates',
      key: eq(pageTemplates.id, record.id),
      column: pageTemplates.workspaceId,
      expected: record.workspaceId,
    })
    tx.insert(pageTemplates)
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
        setWhere: scopeHeld(pageTemplates.workspaceId, record.workspaceId),
      })
      .run()
  }, db)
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
  db.delete(pageTemplateVersions)
    .where(
      and(
        eq(pageTemplateVersions.templateId, id),
        eq(pageTemplateVersions.workspaceId, workspaceId),
      ),
    )
    .run()
  db.delete(pageTemplates)
    .where(and(eq(pageTemplates.id, id), eq(pageTemplates.workspaceId, workspaceId)))
    .run()
  return true
}
