/**
 * /api/admin/export-schedule : GET the schedule with its run history, PUT turns it on or
 * replaces it (the zone is always stated), DELETE turns it off. Owner only.
 */
import { z } from 'zod'
import * as exportBundlesRepo from '@learning-hub/db/repos/export-bundles'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { l7Guard } from '../../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'audit.read',
} as const

const idPart = z.string().trim().min(1).max(200)
const querySchema = z.object({ workspaceId: idPart, actorId: idPart })
const putSchema = querySchema.extend({
  cadence: z.enum(['weekly', 'monthly']),
  weekday: z.number().int().optional(),
  dayOfMonth: z.number().int().optional(),
  hour: z.number().int(),
  timeZone: z.string().trim().min(1).max(100),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId, actorId } = readQuery(req, querySchema)
  // Identity comes from the verified session, never the payload: the client-sent actorId is only a
  // claim, and it names a workspace MEMBER row (the id the repo checks), so the session must be the
  // actor that row is linked to; the principal must also belong to this workspace.
  const principal = requirePrincipal(req)
  // A standing export is the bundle surface on a cadence: it needs `audit.read`, the capability
  // that covers reading and exporting the audit log (#4871). The repo's owner-role check stays.
  requirePrincipal(req, { capability: 'audit.read', workspaceId: workspaceId })
  assertMemberClaim(principal, workspaceId, actorId)
  const out = l7Guard(() => ({
    schedule: exportBundlesRepo.getSchedule(workspaceId, actorId),
    runs: exportBundlesRepo.listScheduleRuns(workspaceId, actorId),
  }))
  return Response.json(out)
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId, actorId, ...spec } = await readJson(req, putSchema)
  // Identity comes from the verified session, never the payload: the client-sent actorId is only a
  // claim, and it names a workspace MEMBER row (the id the repo checks), so the session must be the
  // actor that row is linked to; the principal must also belong to this workspace.
  const principal = requirePrincipal(req)
  // A standing export is the bundle surface on a cadence: it needs `audit.read`, the capability
  // that covers reading and exporting the audit log (#4871). The repo's owner-role check stays.
  requirePrincipal(req, { capability: 'audit.read', workspaceId: workspaceId })
  assertMemberClaim(principal, workspaceId, actorId)
  const schedule = l7Guard(() => exportBundlesRepo.setSchedule(workspaceId, actorId, spec))
  return Response.json({ schedule })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId, actorId } = readQuery(req, querySchema)
  // Identity comes from the verified session, never the payload: the client-sent actorId is only a
  // claim, and it names a workspace MEMBER row (the id the repo checks), so the session must be the
  // actor that row is linked to; the principal must also belong to this workspace.
  const principal = requirePrincipal(req)
  // A standing export is the bundle surface on a cadence: it needs `audit.read`, the capability
  // that covers reading and exporting the audit log (#4871). The repo's owner-role check stays.
  requirePrincipal(req, { capability: 'audit.read', workspaceId: workspaceId })
  assertMemberClaim(principal, workspaceId, actorId)
  const cleared = l7Guard(() => exportBundlesRepo.clearSchedule(workspaceId, actorId))
  return Response.json({ cleared })
})
