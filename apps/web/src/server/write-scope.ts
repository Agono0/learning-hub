/**
 * The workspace a content write belongs to (MIG-002, #2421).
 *
 * A session may be pinned to a workspace, which settles it. Otherwise the install's own workspace
 * settles it when there is exactly one: that is the same rule the backfill uses, so a hosted install
 * with one workspace fills the column and a single-device install, which holds no workspace row at
 * all, writes null - the meaning those rows always had.
 */
import { memberWorkspaces } from '@learning-hub/db/repos/workspace-admin'
import type { Principal } from '@learning-hub/core/auth/index'

export function writeScope(principal: Principal): { workspaceId: string | null } {
  if (principal.workspaceId) return { workspaceId: principal.workspaceId }
  const seat = memberWorkspaces(principal.actorId)[0]
  return { workspaceId: seat?.workspaceId ?? null }
}
