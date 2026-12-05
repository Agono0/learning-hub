/** The last template applied to a page (spec 04 PGS-262 rule 8, migration 285). */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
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
  db.insert(pageTemplateApplications)
    .values(row)
    .onConflictDoUpdate({ target: pageTemplateApplications.pageId, set: row })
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
