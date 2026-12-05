import { asc, eq } from 'drizzle-orm'
import { defaultRegistry, exportMarkdown, toBlockMap } from '@learning-hub/core/blocks/index'
import { noteTags } from '@learning-hub/core/note-system/index'
import { getDb, type LearningHubDB } from '../client'
import { noteTagIndex, workspacePages } from '../schema'
import { readPageBlocks } from './blocks'

/**
 * The tag index writer (notes bundle C), kept apart from `note-system.ts` so the page repository
 * can call it after every page write without an import cycle.
 */

export function pageMarkdown(db: LearningHubDB, pageId: string): string {
  try {
    return exportMarkdown(
      defaultRegistry,
      // readPageBlocks reads the JSON body without copying it into block rows, so indexing a page
      // never migrates a body. Deleted blocks are skipped by the exporter's live child walk.
      toBlockMap(readPageBlocks(pageId, db)),
    )
  } catch {
    // An unreadable body keeps the page out of text search but never breaks the others.
    return ''
  }
}

/**
 * Rebuilds the tag rows of one page from its body and its `tags` property. The caller passes a
 * transaction handle when it is inside one, so a page write and its index commit together.
 */
export function reindexPageTags(db: LearningHubDB, workspaceId: string, pageId: string): number {
  const page = db.select().from(workspacePages).where(eq(workspacePages.id, pageId)).get()
  db.delete(noteTagIndex).where(eq(noteTagIndex.pageId, pageId)).run()
  if (
    !page ||
    page.workspaceId !== workspaceId ||
    page.kind === 'database' ||
    page.kind === 'layout' ||
    page.kind === 'template'
  )
    return 0
  const tags = noteTags({
    text: pageMarkdown(db, pageId),
    properties: (page.properties ?? {}) as Record<string, unknown>,
  })
  if (tags.length === 0) return 0
  db.insert(noteTagIndex)
    .values(
      tags.map((t) => ({
        pageId,
        workspaceId,
        tag: t.key,
        label: t.label,
        uses: t.count,
        source: (t.inline && t.property ? 'both' : t.inline ? 'inline' : 'property') as
          'inline' | 'property' | 'both',
      })),
    )
    .run()
  return tags.length
}

/** The tags one page carries, in key order. The key is already normalized for comparison. */
export function listPageTags(
  pageId: string,
  db: LearningHubDB = getDb(),
): { key: string; label: string }[] {
  return db
    .select({ key: noteTagIndex.tag, label: noteTagIndex.label })
    .from(noteTagIndex)
    .where(eq(noteTagIndex.pageId, pageId))
    .orderBy(asc(noteTagIndex.tag))
    .all()
}
