/**
 * Route id plumbing and workspace scope for the exam handlers. Same shape as the tasks
 * handlers: `[id]` segments arrive as a promise of params.
 *
 * What a caller may do on this surface is decided at each method, not here: a read that returns
 * profiles, sittings or scores asks `exam.read` at the guard, and anything that writes a sitting, or
 * reads answer content, is a session's alone. The rule, one sentence: a workspace key may read what
 * a workspace owns, but not answer content, because the same reasoning that put `study.state` in
 * front of an offline pack applies to a sitting's review.
 */
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import type { Principal } from '@learning-hub/core/auth/index'
import { ApiError } from '@/lib/api'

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
