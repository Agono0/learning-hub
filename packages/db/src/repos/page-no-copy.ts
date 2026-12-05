/**
 * The no-copy mark on a page (spec 09 COL-431 rule 4).
 *
 * One column, read on its own so the copy route does not have to change the page model to see it:
 * the flag decides whether whole-page copy is allowed, and the core `Page` type carries the page's
 * structure rather than its permissions.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { workspacePages } from '../schema'

/** True when an owner has turned copying off for this page. A page that is not there reads false. */
export function isPageNoCopy(pageId: string, opts: { db?: LearningHubDB } = {}): boolean {
  const db = opts.db ?? getDb()
  const row = db
    .select({ noCopy: workspacePages.noCopy })
    .from(workspacePages)
    .where(eq(workspacePages.id, pageId))
    .get()
  return row?.noCopy === true
}
