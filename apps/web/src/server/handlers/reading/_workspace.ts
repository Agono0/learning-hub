/**
 * The workspace a new reading source is written to.
 *
 * The same rule as the exam handlers (`examWorkspace` in exam-profiles/_shared.ts): a principal
 * pinned to a workspace (an API key, a session with one) writes to that workspace. The install
 * owner with no pin writes to the install's own workspace, 'local'. Anyone else has no workspace
 * and is refused, so a route that later admits members cannot fall back to the install's rows.
 *
 * A pinned owner therefore writes to the pin, and reads of 'local' sources are not scoped by it yet.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import { LOCAL_WORKSPACE_ID } from '@learning-hub/db'
import { ApiError } from '@/lib/api'

export function sourcesWorkspace(principal: Principal): string {
  if (principal.workspaceId) return principal.workspaceId
  if (principal.isOwner) return LOCAL_WORKSPACE_ID
  throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
}
