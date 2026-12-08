/**
 * GET /api/automation-index?workspaceId=&viewerId= : every rule in the workspace with its
 * health, trouble first (AIX-001). `viewerId` narrows the list to that person's own rules,
 * the view a plain member gets. A read-only view: nothing here changes a rule (AIX-001
 * rule 4), and the advisory flags never pause anything (AIX-002 rule 3).
 */
import { z } from 'zod'
import * as automationHealthRepo from '@learning-hub/db/repos/automation-health'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'automation.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  viewerId: z.string().trim().min(1).max(200).optional(),
})

export const GET = withRoute(async (req: Request) => {
  // The index lists the workspace's automations, so it asks for the capability that reads them
  // rather than only a seat: a member holding no capabilities sees nothing (#6115).
  const principal = requirePrincipal(req, { capability: 'automation.read' })
  const { workspaceId, viewerId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  // `viewerId` narrows the list to one person's rules, so it is a claim like any other: it is
  // resolved to the caller's own member row and refused when it names anyone else. With no
  // `viewerId` the caller reads the workspace index, which the seat they just proved entitles them
  // to. No capability is asked: the narrowed view is the caller's own rows (AIX-001).
  const viewer = viewerId ? memberIdForActor(workspaceId, principal.actorId) : null
  if (viewerId && viewerId !== viewer) {
    throw new ApiError(403, 'Not your rules', undefined, 'viewer_mismatch')
  }
  const rows = automationHealthRepo.listIndex(workspaceId, viewer ? { viewerId: viewer } : {})
  return Response.json({ rules: rows })
})
