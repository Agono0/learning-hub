/**
 * Route id plumbing and workspace scope for the exam handlers. Same shape as the tasks
 * handlers: `[id]` segments arrive as a promise of params.
 */
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import type { Principal } from '@learning-hub/core/auth/index'
import { ApiError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export type IdContext = { params: Promise<{ id: string }> }

/** The positive integer profile id of a route, or null when it is not one. */
export async function examProfileId(ctx: IdContext): Promise<number | null> {
  const id = Number((await ctx.params).id)
  return Number.isInteger(id) && id > 0 ? id : null
}

/**
 * The workspace an exam request acts in.
 *
 * A principal pinned to a workspace (an API key, a session with one) acts in that workspace. The
 * install owner with no pin acts in the install's own workspace. Anyone else has no workspace to
 * act in and is refused, so a route that later admits members still cannot fall back to the
 * install's rows.
 */
export function examWorkspace(principal: Principal): string {
  if (principal.workspaceId) return principal.workspaceId
  if (principal.isOwner) return examProfilesRepo.EXAM_WORKSPACE_DEFAULT
  throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
}

/**
 * The verified caller and the workspace its exam rows live in.
 *
 * The capability is the one `/api/curriculum/exam-attempts` already names for this domain: reading a
 * profile, a sitting or its result is `exam.read`, and everything that changes one - starting, saving,
 * submitting, discarding - is `exam.sit`. Naming it here is what lets an API key reach the family at
 * all: without a capability `requirePrincipal` refuses every key with `key_route_ungated`, so no key
 * could act on a sitting however it was scoped, and the workspace pin these routes enforce could not
 * be reached either. Each handler names its own capability, because the generated key-route table
 * reads the name at the call site: a helper that computed it would leave every exam row saying
 * `none`, which is the record this change is fixing.
 *
 * The guard is synchronous in `@/lib/auth`; `await` keeps this correct for a suite that wraps it
 * with an async function and still returns the same principal.
 */
export async function examRequest(
  req: Request,
  capability: 'exam.read' | 'exam.sit',
): Promise<{ principal: Principal; workspaceId: string }> {
  const principal = await requirePrincipal(req, { capability })
  return { principal, workspaceId: examWorkspace(principal) }
}
