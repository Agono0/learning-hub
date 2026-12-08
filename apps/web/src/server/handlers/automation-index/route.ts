/**
 * GET /api/automation-index?workspaceId=&viewerId= : every rule in the workspace with its
 * health, trouble first (AIX-001). `viewerId` narrows the list to that person's own rules,
 * the view a plain member gets. A read-only view: nothing here changes a rule (AIX-001
 * rule 4), and the advisory flags never pause anything (AIX-002 rule 3).
 */
import { z } from 'zod'
import * as automationHealthRepo from '@learning-hub/db/repos/automation-health'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

const access = { public: false, scope: 'workspace-member' } as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  viewerId: z.string().trim().min(1).max(200).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId, viewerId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  const rows = automationHealthRepo.listIndex(workspaceId, viewerId ? { viewerId } : {})
  return Response.json({ rules: rows })
})
