/**
 * GET /api/admin/limit-warnings?workspaceId=&tz= — the warning before the refusal (WS-2, ALW-001
 * to ALW-003): each metered limit with its state, both numbers and the honest ways forward. It
 * reads the numbers enforcement reads, uses one stated threshold for every limit, and changes
 * nothing about what works.
 *
 * POST /api/admin/limit-warnings — dismiss the notice for the current approach. The dismissal
 * lasts until the state clears (ALW-003 rule 4).
 */
import { z } from 'zod'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import * as limitWarningsRepo from '@learning-hub/db/repos/limit-warnings'
import { APPROACHING_FRACTION, dismissWarning } from '@learning-hub/core/admin/limit-warnings'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { readLimitWarnings } from '@/server/limit-warnings'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'members.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  tz: z.string().trim().min(1).max(60).default('UTC'),
})
const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  limitKey: z.string().trim().min(1).max(100),
  tz: z.string().trim().min(1).max(60).default('UTC'),
})

function requireSeat(workspaceId: string, actorId: string): void {
  if (!memberIdForActor(workspaceId, actorId))
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId, tz } = readQuery(req, querySchema)
  const principal = requirePrincipal(req, { capability: 'members.read', workspaceId })
  requireSeat(workspaceId, principal.actorId)
  const warnings = readLimitWarnings({ workspaceId, tz, now: new Date().toISOString() })
  return Response.json({ approachingFraction: APPROACHING_FRACTION, warnings })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const principal = requirePrincipal(req, {
    capability: 'members.read',
    workspaceId: body.workspaceId,
  })
  requireSeat(body.workspaceId, principal.actorId)
  const warning = readLimitWarnings({
    workspaceId: body.workspaceId,
    tz: body.tz,
    now: new Date().toISOString(),
  }).find((w) => w.limitKey === body.limitKey)
  if (!warning) throw new ApiError(404, 'No such limit', undefined, 'unknown_limit')
  limitWarningsRepo.writeLedgerEntry(body.workspaceId, dismissWarning(warning))
  return Response.json({ dismissed: true })
})
