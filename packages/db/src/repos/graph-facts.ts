/**
 * Node facts for graph filters (spec 05.22 KNW-360): the fields conditions
 * read - title, tags, kind, created/updated times, link count and page
 * properties - assembled from the stored pages and the tag index. Only live
 * pages of the workspace are read; deleted pages never appear in a filter
 * result. Times come out as ISO strings because the core filter model
 * compares ISO; the stored columns are epoch ms.
 */
import { eq } from 'drizzle-orm'
import type { GraphNodeFacts } from '@learning-hub/core/knowledge-graph/index'
import { getDb, type LearningHubDB } from '../client'
import { noteTagIndex, workspacePages } from '../schema'
import { workspaceLinkRows } from './page-links'

function iso(ms: number | null): string | null {
  return ms === null ? null : new Date(ms).toISOString()
}

/** The filter facts of every live page in the workspace, in page id order. */
export function storedGraphNodeFacts(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): GraphNodeFacts[] {
  const pages = db
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
    .filter((p) => p.deletedAt === null)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
  const tagRows = db
    .select()
    .from(noteTagIndex)
    .where(eq(noteTagIndex.workspaceId, workspaceId))
    .all()
  const tagsByPage = new Map<string, string[]>()
  for (const t of tagRows) {
    const list = tagsByPage.get(t.pageId) ?? []
    list.push(t.label)
    tagsByPage.set(t.pageId, list)
  }
  // Degree comes from the same collapsed graph the view draws, and only from this workspace's rows.
  const degree = new Map<string, number>()
  const links = workspaceLinkRows(workspaceId, db).filter((r) => r.targetPageId !== null)
  const live = new Set(pages.map((p) => p.id))
  const seen = new Set<string>()
  for (const l of links) {
    if (!l.targetPageId) continue
    if (!live.has(l.sourcePageId) || !live.has(l.targetPageId)) continue
    if (l.sourcePageId === l.targetPageId) continue
    const key = `${l.sourcePageId}\u0000${l.targetPageId}`
    if (seen.has(key)) continue
    seen.add(key)
    degree.set(l.sourcePageId, (degree.get(l.sourcePageId) ?? 0) + 1)
    degree.set(l.targetPageId, (degree.get(l.targetPageId) ?? 0) + 1)
  }
  return pages.map((p) => ({
    id: p.id,
    title: p.title,
    degree: degree.get(p.id) ?? 0,
    tags: tagsByPage.get(p.id) ?? [],
    createdAt: iso(p.createdAt),
    updatedAt: iso(p.updatedAt),
    kind: p.kind,
    properties: p.properties,
  }))
}
