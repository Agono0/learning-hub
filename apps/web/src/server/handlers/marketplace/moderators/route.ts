/**
 * /api/marketplace/moderators — who may moderate, and who decides that (workspace rule 11).
 *
 * `marketplace.moderate` is allowlist-only, so the grant itself needs a guard that can be satisfied
 * on day one, or the queue could never be used: every report would 403 and nothing could be done
 * about it. That guard is the install's OWNER — the actor the pairing code created, which exists
 * before anyone signs in and cannot be lost to a role edit. The owner writes the first row
 * (possibly their own) and the marketplace has a moderator; the owner also removes one.
 *
 * GET    -> { moderators, canModerate }
 * POST   { userKey, note? } -> { ok, moderator }    idempotent
 * DELETE { userKey }        -> { ok, revoked }
 * 403 { error, code: 'owner_required' } for anyone who is not the owner.
 */
import { z } from 'zod'
import {
  grantModerator,
  listModerators,
  revokeModerator,
} from '@learning-hub/db/repos/marketplace-trust'
import { getOwnerActorId } from '@learning-hub/db/repos/owner-auth'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import type { Principal } from '@learning-hub/core/auth/index'

export const access = { public: false, scope: 'actor', capability: 'marketplace.moderate' } as const

export const OWNER_REQUIRED_CODE = 'owner_required'

/** A 403 when this principal is not the install's owner, or null when it is. */
export function ownerRefusal(principal: Principal): Response | null {
  // Editing the moderator allowlist is owner-only for a person, and closed to keys: a key acts as
  // the actor that minted it, so an owner-minted key would otherwise be able to grant moderation.
  requireKeyHolds(principal, 'marketplace.moderate')
  const owner = getOwnerActorId()
  if (owner && principal.actorId && principal.actorId === owner) return null
  return Response.json(
    {
      error: 'Only the owner of this install can change the moderator allowlist.',
      code: OWNER_REQUIRED_CODE,
    },
    { status: 403 },
  )
}

const postSchema = z.object({
  userKey: z.string().trim().min(1).max(200),
  note: z.string().trim().max(500).optional(),
})

const deleteSchema = z.object({ userKey: z.string().trim().min(1).max(200) })

export const GET = withRoute(async (req: Request) => {
  const refusal = ownerRefusal(requirePrincipal(req))
  if (refusal) return refusal
  const moderators = listModerators()
  return Response.json({ moderators, canModerate: moderators.length > 0 })
})

export const POST = withRoute(async (req: Request) => {
  const refusal = ownerRefusal(requirePrincipal(req))
  if (refusal) return refusal
  const body = await readJson(req, postSchema)
  return Response.json({ ok: true, moderator: grantModerator(body) })
})

export const DELETE = withRoute(async (req: Request) => {
  const refusal = ownerRefusal(requirePrincipal(req))
  if (refusal) return refusal
  const body = await readJson(req, deleteSchema)
  return Response.json({ ok: true, revoked: revokeModerator(body.userKey) })
})
