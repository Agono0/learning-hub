/**
 * A row addressed by id, refused when it belongs to another workspace (#7089).
 *
 * This is the rule `sameDeckWorkspace` (`./deck-scope.ts`) applies to a query, applied instead to a
 * row already in hand: a null workspace is the install's own content and stays reachable, and a row
 * that names a workspace is reachable only from that workspace. The query predicate needs two arms
 * because `eq(column, null)` compiles and never matches; a row needs one comparison, and the null arm
 * above it is what keeps a row written before workspaces existed from becoming unreachable.
 *
 * It is deliberately not `requireDeckRowInCallerWorkspace` (`./deck-scope.ts`), and the difference is
 * one case rather than a difference of style. That guard refuses a null-workspace deck to any caller
 * inside a workspace, because a deck is always owned by one and a key's pin has to hold it. The rows
 * guarded here are older than the workspace column and many are still null: goals, habits, quotes and
 * images written by the install itself. Refusing those to a workspace member would hide the install's
 * own content from everyone but a session, so a null row is served. Every other case agrees with the
 * deck guard: a set workspace that is not the caller's is refused, including when the caller's own
 * workspace is null. The refusal is 403 with a code, for the reason that guard gives: a caller in the
 * wrong workspace and a caller naming a row that is gone are different mistakes.
 */
import { ApiError } from '@/lib/api'
import type { Principal } from '@learning-hub/core/auth/index'
import { writeScope } from '@/server/write-scope'

/** Refuse a row that names a workspace other than the caller's; a null workspace is the install's. */
export function requireRowInCallerWorkspace(
  rowWorkspaceId: string | null | undefined,
  callerWorkspaceId: string | null,
): void {
  if (rowWorkspaceId === null || rowWorkspaceId === undefined) return
  if (rowWorkspaceId !== callerWorkspaceId) {
    throw new ApiError(
      403,
      'That row is not in this workspace',
      undefined,
      'row_not_in_workspace',
    )
  }
}

/**
 * The guard as a route calls it: the row's workspace against the scope the caller's own write would
 * land in.
 *
 * `principal.workspaceId` is the wrong side of the comparison, and #7611 shipped it that way for a
 * few hours. An owner who created a workspace holds a seat in it but their session is not pinned to
 * it, so `principal.workspaceId` is null while `writeScope` answers that workspace - which is where
 * every row the owner writes lands. Comparing against the pin therefore refused the owner their own
 * goals, habits, quotes, ideas, images and palace entries on any install with a workspace. The scope
 * that wrote the row is the scope that has to read it.
 *
 * The owner is not exempted from the comparison: an owner with no seat writes null rows and reaches
 * the install's content, and an owner with a seat reaches their workspace's rows and not another
 * workspace's, which is what the list reads already do.
 */
export function requireRowInCallerScope(
  rowWorkspaceId: string | null | undefined,
  principal: Principal,
): void {
  requireRowInCallerWorkspace(rowWorkspaceId, writeScope(principal).workspaceId)
}
