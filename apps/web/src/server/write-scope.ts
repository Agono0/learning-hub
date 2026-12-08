/**
 * The workspace a content write belongs to (MIG-002, #2421).
 *
 * A session may be pinned to a workspace, which settles it. Otherwise the caller's seats settle it:
 * exactly one seat is that workspace, and no seat at all is the install's own content - the same
 * rule the backfill uses, so a hosted install with one workspace fills the column and a single-device
 * install, which holds no workspace row at all, writes null.
 *
 * Two or more seats and no pin is an ambiguity, not a default (#8304). This used to answer the first
 * seat in join order, so an unpinned account holding two workspaces wrote into whichever it joined
 * first, and nothing in the row or the response said a choice had been made. A write scope that
 * throws is found in a test; a write scope that guesses is found in someone's data weeks later. The
 * caller pins the workspace it means and writes again.
 */
import { ApiError } from '@/lib/api'
import { memberWorkspaces } from '@learning-hub/db/repos/workspace-admin'
import type { Principal } from '@learning-hub/core/auth/index'

export function writeScope(principal: Principal): { workspaceId: string | null } {
  if (principal.workspaceId) return { workspaceId: principal.workspaceId }
  const seats = memberWorkspaces(principal.actorId)
  if (seats.length === 0) return { workspaceId: null }
  if (seats.length === 1) return { workspaceId: seats[0]!.workspaceId }
  throw new ApiError(
    400,
    'This account holds seats in more than one workspace, so a write needs to name one',
    { workspaces: seats.map((seat) => seat.workspaceId) },
    'workspace_ambiguous',
  )
}
