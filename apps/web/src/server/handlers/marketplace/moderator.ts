/**
 * Who may moderate (spec 07.03 MKT-202 and MKT-205, workspace rule 11).
 *
 * `marketplace.moderate` is an allowlist-only capability: no workspace role holds it, so being
 * signed in does not make anyone a moderator. Both review routes go through here, because the
 * queue carries what reporters wrote and a decision hides or removes someone else's work.
 *
 * A refusal is a plain 403 with a code the panel reads to stay off the screen entirely, rather than
 * a screen that tells a visitor they are not allowed to see something they never asked for.
 */
import { listModerators } from '@learning-hub/db/repos/marketplace-trust'
import { mayModerate } from '@learning-hub/core/online/moderation'
import type { Principal } from '@learning-hub/core/auth/index'
import { requireKeyHolds } from '@/lib/auth'

export const MODERATOR_FORBIDDEN_CODE = 'moderator_required'

/** A 403 for a principal that is not on the allowlist, or null when it may moderate. */
export function moderationRefusal(principal: Principal): Response | null {
  // A key is not a moderator. The allowlist is keyed by actor id, and a key acts as the actor that
  // minted it, so without this a key held by a moderator would moderate. `marketplace.moderate` is
  // allowlist-only, so no scope carries it and every key is refused here.
  requireKeyHolds(principal, 'marketplace.moderate')
  if (mayModerate(principal.actorId, listModerators())) return null
  return Response.json(
    {
      error: 'Moderating the marketplace needs an allowlist grant.',
      code: MODERATOR_FORBIDDEN_CODE,
    },
    { status: 403 },
  )
}
