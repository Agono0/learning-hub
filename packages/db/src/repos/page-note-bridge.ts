import { eq } from 'drizzle-orm'
import { normalizePageTarget } from '@learning-hub/core/pages/links'
import { getDb, type LearningHubDB } from '../client'
import { notes, workspacePageAliases, workspacePageBodies } from '../schema'
import { withTransaction } from '../transaction'
import { createStoredPage } from './pages'
import { invalidatePageBlocks } from './blocks'
import { ensurePersonalPageWorkspace } from './workspaces'

/** One-time additive projection. Never overwrites a snapshot or mutates a legacy note. */
export function projectLegacyNotes(db: LearningHubDB = getDb()) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const workspaceId = ensurePersonalPageWorkspace(handle)
    let imported = 0
    for (const note of tx.select().from(notes).all()) {
      const exists = tx
        .select()
        .from(workspacePageAliases)
        .where(eq(workspacePageAliases.legacyNoteId, note.id))
        .get()
      if (exists) continue
      const page = createStoredPage(
        { workspaceId, title: note.title, markdown: note.content },
        handle,
      )
      tx.insert(workspacePageAliases)
        .values({
          workspaceId,
          alias: `note:${note.id}`,
          normalized: normalizePageTarget(`note:${note.id}`),
          pageId: page.id,
          legacyNoteId: note.id,
        })
        .run()
      tx.update(workspacePageBodies)
        .set({ legacyContent: note.content })
        .where(eq(workspacePageBodies.pageId, page.id))
        .run()
      // Not a body write today; kept so a later body write here cannot leave stale block rows.
      invalidatePageBlocks(handle, page.id)
      imported++
    }
    return { workspaceId, imported }
  }, db)
}
