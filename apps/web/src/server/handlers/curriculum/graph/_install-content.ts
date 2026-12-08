/**
 * The prerequisite graph is the install's own content, so changing it is the install owner's act
 * (#8296).
 *
 * `concept_dependencies` is `source_concept` → `target_concept` and nothing else: no workspace, no
 * course, no row a scope could hang from. That shape is a decision the tree already made twice over -
 * the per-course DAG is `concept_dag_nodes` / `concept_dag_edges`, which hang off `courses` and
 * therefore off a workspace, so a graph that belongs to a workspace already has its own table - and
 * the prerequisite graph is the name-keyed one that belongs to the install, the way install
 * curriculum does (#7089, #6433).
 *
 * What was wrong is the door, not the table. `content.edit` and `content.delete` say the caller may
 * change content *somewhere*; neither says the change is to the one graph every workspace on the
 * install shares. A member of one workspace holding `content.edit` could therefore add an edge that
 * every other workspace's remedial verdict reads, overwrite the `strength` of an edge someone else
 * wrote, and delete an edge by id that another workspace depends on - all with a capability that
 * never claimed to reach that far.
 *
 * So the door asks whose content this is: a workspace member's `content.edit` is their workspace's
 * content, and the install's graph is not it. The owner keeps it, in whatever scope their session
 * carries, because the graph is theirs either way and the editor lives inside the app.
 *
 * The other reading of #8296 - that the graph is per workspace and the table needs a workspace
 * column, a backfill and a scope on every read - is a schema change and is not this: nothing here
 * would have to be undone for it, because a door that names the content is the right door under
 * either answer, and it would then name a workspace's graph instead of the install's.
 */
import { ApiError } from '@/lib/api'
import type { Principal } from '@learning-hub/core/auth/index'

/**
 * Throws unless the caller may change install-level content.
 *
 * A member and a member's key are refused; the owner is admitted. `isOwner` is the field the rest of
 * the tree uses for exactly this question (`apps/web/src/server/handlers/reading/guard.ts`), because
 * a seat says someone belongs to a workspace and a role says what they may do there - neither says
 * anything about the install's own rows.
 */
export function requireInstallContentWrite(principal: Principal): void {
  if (principal.isOwner) return
  throw new ApiError(
    403,
    'The prerequisite graph is the install\u2019s own content, so only its owner can change it',
    undefined,
    'install_content_owner_only',
  )
}
