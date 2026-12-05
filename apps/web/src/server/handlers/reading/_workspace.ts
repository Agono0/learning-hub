/**
 * The workspace a new reading source WILL be written to. Not used yet: every source is still
 * written to 'local' (the column default and `createSource`'s default), on purpose.
 *
 * For the follow-up that scopes reads and writes together, after the sync merge key for `sources`
 * carries a workspace id (issue #3015). Until then two kinds of value in the column would let rows
 * from two workspaces merge on title and added_at.
 *
 * The rule is the exam rule (`examWorkspace` in exam-profiles/_shared.ts): a pinned principal gets
 * its pin, the unpinned install owner gets 'local', anyone else is refused. Once it is used, an
 * owner key or session pinned to a tenant workspace writes to the pin and no longer sees 'local'
 * sources, as for exam rows.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import { LOCAL_WORKSPACE_ID } from '@learning-hub/db/repos/plans-usage'
import { ApiError } from '@/lib/api'

export function sourcesWorkspace(principal: Principal): string {
  if (principal.workspaceId) return principal.workspaceId
  if (principal.isOwner) return LOCAL_WORKSPACE_ID
  throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
}
