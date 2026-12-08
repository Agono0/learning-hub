/**
 * The address a deletion notice can be mailed to (#3808, REL-1903 rule 6).
 *
 * The notice is about the account, so the address has to be the account's own and nothing else. This
 * install holds one person's library and one workspace owner, and `workspace_members.email` is the
 * only address the schema records for them (`packages/db/src/schema/26-...`, ADX-001). So the owner
 * member's active row is the address, and a null answer is a real answer: an install whose owner row
 * is gone or has no address cannot be mailed, and the notifier says so instead of sending a message
 * to an address nobody chose.
 *
 * Nothing here guesses an address from a session, a handle or an invite: a notice sent to the wrong
 * person is worse than a notice the sweep retries, and the sweep is what a throw causes.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import { workspaceMembers } from '../schema'
import { getDb, type LearningHubDB } from '../client'

/** The owner's address, or null when this install has no active owner row with one. */
export function ownerMailAddress(opts: { db?: LearningHubDB } = {}): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ email: workspaceMembers.email })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.role, 'owner'),
        eq(workspaceMembers.state, 'active'),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .orderBy(asc(workspaceMembers.joinedAt))
    .limit(1)
    .get()
  const email = row?.email?.trim() ?? ''
  // A row with an empty or addressless value is not an address: the schema says NOT NULL, and a
  // blank string passes that check while being unusable.
  return email.includes('@') ? email : null
}
