import { ApiError } from '@/lib/api'
import { requireWorkspaceMember } from '@/lib/auth'
import type { Principal } from '@learning-hub/core/auth/index'

/**
 * The caller must hold a seat in the workspace the rule is reached through.
 *
 * A rule's workspace matching the one the caller names proves only that the rule belongs to a
 * workspace they named. Membership is what proves they may act there at all: without it a
 * signed-in principal from any workspace could name another workspace in the query or the body and
 * read, rewrite, enable, backfill or delete that workspace's rules.
 *
 * PAPI-005 rule 6 says a rule of another workspace is reported as missing, not as forbidden, so a
 * refusal answers 404 rather than the 403 `requireWorkspaceMember` raises on its own.
 */
export function requireRuleWorkspace(principal: Principal, workspaceId: string): void {
  try {
    requireWorkspaceMember(principal, workspaceId)
  } catch {
    throw new ApiError(404, 'Rule not found')
  }
}
