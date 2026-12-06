/** The last template applied to a page (spec 04 PGS-262 rule 8, migration 285). */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { assertScopeHeld, scopeHeld } from './scope-guard'
import { pageTemplateApplications, type PageTemplateApplicationRow } from '../schema'

export function recordTemplateApplication(
  input: {
    pageId: string
    workspaceId: string
    templateId: string
    templateVersion: number
    mode: 'insert' | 'replace'
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): void {
  const db = opts.db ?? getDb()
  const row = { ...input, appliedAt: opts.now ?? Date.now() }
  // One application row per page, keyed on the page alone: a page id from another workspace would
  // otherwise carry that row across with it.
  assertScopeHeld(db, {
    table: pageTemplateApplications,
    tableName: 'page_template_applications',
    key: eq(pageTemplateApplications.pageId, input.pageId),
    column: pageTemplateApplications.workspaceId,
    expected: input.workspaceId,
  })
  db.insert(pageTemplateApplications)
    .values(row)
    .onConflictDoUpdate({
      target: pageTemplateApplications.pageId,
      set: row,
      setWhere: scopeHeld(pageTemplateApplications.workspaceId, input.workspaceId),
    })
    .run()
}

export function getTemplateApplication(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): PageTemplateApplicationRow | null {
  const db = opts.db ?? getDb()
  return (
    db
      .select()
      .from(pageTemplateApplications)
      .where(eq(pageTemplateApplications.pageId, pageId))
      .get() ?? null
  )
}
