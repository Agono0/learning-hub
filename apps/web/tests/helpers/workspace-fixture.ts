/**
 * A live workspace row for the id a lane's fixtures name.
 *
 * The automations routes check the caller's seat in the workspace a rule is reached through
 * (`requireRuleWorkspace`), and the owner's seat is the workspace row itself — owner-auth, "the
 * owner always has a seat in a live workspace". A fixture that names a workspace id with no row
 * behind it now answers 404, which is the rule working rather than a broken test, so each lane's
 * fixture creates the row it names.
 *
 * An id a test uses as a stranger's workspace is deliberately left without a row: those are the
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
