/**
 * POST /api/raids — opens a raid (spec 21 SOC-1404).
 *
 * The raid's limit is not set here and cannot be: it is PARTY_RAID_MEMBER_LIMIT in the rules, and the
 * response states it so the page shows the same number the join enforces. The target is what the group
 * is aiming at; nothing per-member is accepted, because nothing per-member is stored.
 */
import { z } from 'zod'
import { createPartyRaid } from '@learning-hub/db/repos/party-raids'
import { raidJoinRules } from '@learning-hub/core/community'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({
  target: z.number().int().positive(),
  eventId: z.string().min(1).optional(),
  endsAt: z.string().min(1).optional(),
  bossName: z.string().min(1).max(120).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, bodySchema)
  const created = createPartyRaid({
    target: body.target,
    eventId: body.eventId ?? null,
    workspaceId: principal.workspaceId ?? 'local',
    endsAt: body.endsAt ?? null,
    bossName: body.bossName,
  })
  if (!created.ok) {
    throw new ApiError(422, 'That raid cannot be opened', undefined, created.error.code)
  }
  const rules = raidJoinRules(created.record)
  return Response.json(
    {
      id: created.id,
      limit: rules.limit,
      joined: rules.joined,
      placesLeft: rules.placesLeft,
      open: rules.open,
      target: rules.target,
      endsAt: rules.endsAt,
    },
    { status: 201 },
  )
})
