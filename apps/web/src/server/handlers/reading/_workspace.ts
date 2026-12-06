/**
 * The workspace a reading request acts in, for reads and for writes alike.
 *
 * Every handler that reads or writes a source resolves it here, once, and hands the same value to
 * the db functions, which take it as a required argument. That is what keeps the two sides from
 * drifting: there is no call that reads a source without naming the workspace it read it in.
 *
 * The rule is the exam rule (`examWorkspace` in exam-profiles/_shared.ts): a pinned principal gets
 * its pin, the unpinned install owner gets 'local', anyone else is refused. A key or session
 * pinned to a tenant workspace reads and writes the pin and no longer sees 'local' sources, as for
 * exam rows.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import { LOCAL_WORKSPACE_ID } from '@learning-hub/db/repos/plans-usage'
import { ApiError } from '@/lib/api'

export function sourcesWorkspace(principal: Principal): string {
  if (principal.workspaceId) return principal.workspaceId
  if (principal.isOwner) return LOCAL_WORKSPACE_ID
  throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
}
