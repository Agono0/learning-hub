/**
 * A live workspace row for an id a test lane's fixtures name.
 *
 * The routes that take a workspace id from the request now check the caller's seat in it
 * (`requireWorkspaceMember`), and an owner's seat is the workspace row itself, so a fixture naming
 * an id with no row behind it answers 403. The automation rule routes check the caller's seat in
 * the workspace the rule is reached through (`requireRuleWorkspace`), which reports another
 * workspace's rule as missing, so an id with no row behind it answers 404 there. Either way that is
 * the guard working, not a broken test, so each lane seats the id it names.
 *
 * An id a test uses as a stranger's workspace is deliberately left unseated: those are the
 * refusals the same files assert, and seating them would delete the test.
 */
import { eq } from 'drizzle-orm'
import { getDb, workspaces } from '@learning-hub/db'
import { ownerActorId } from './principal'

export function seatWorkspace(id: string): void {
  const db = getDb()
  const existing = db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.id, id))
    .get()
  if (existing) return
  db.insert(workspaces)
    .values({ id, name: id, slug: id, createdBy: ownerActorId(), createdWith: {} })
    .run()
}
