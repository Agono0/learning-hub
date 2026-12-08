/**
 * One capture's owner check, for every capture route that takes an id.
 *
 * A capture belongs to the member who captured it; the workspace owner also reaches the rows that predate
 * ownership, which is the rule `captureInViewerScope` states and `listQuickCaptures` applies to the list.
 *
 * The refusal is the 404 an unknown id gets, in the same body the repos use: a 403 would tell a member the
 * row exists and belongs to someone else, which is a fact they did not have before they asked.
 */
import { captureInViewerScope, findCapture } from '@learning-hub/db/repos/capture-intake'
import type { Principal } from '@learning-hub/core/auth/index'

export const CAPTURE_NOT_FOUND = 'No capture with that id.'

/** The same refusal for a list of ids: one id out of scope refuses the whole request, so a bulk action
 * never half-applies and never tells the caller which id it was. */
export function captureOwnerGuardAll(
  principal: Principal,
  ids: number[],
  body: Record<string, unknown> = { error: CAPTURE_NOT_FOUND },
): Response | null {
  for (const id of ids) {
    const refusal = captureOwnerGuard(principal, id, body)
    if (refusal !== null) return refusal
  }
  return null
}

export function captureOwnerGuard(
  principal: Principal,
  id: number,
  body: Record<string, unknown> = { error: CAPTURE_NOT_FOUND },
): Response | null {
  const row = findCapture(id)
  if (row !== null && captureInViewerScope(row, principal)) return null
  return Response.json(body, { status: 404 })
}
