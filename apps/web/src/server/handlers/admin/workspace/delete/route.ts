/**
 * POST /api/admin/workspace/delete — schedule a workspace delete (ADX-006,
 * spec 15.4): owner only, typed name, then read-only with a banner naming
 * the date (rules 1 and 2). Billing stops at the scheduled date (rule 6).
 */
import { z } from 'zod'
import {
  pendingWorkspaceDeletion,
  scheduleWorkspaceDelete,
  workspaceEmptinessCounts,
  workspaceForAdmin,
} from '@learning-hub/db/repos/workspace-admin'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'danger.delete-workspace',
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  typedName: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // The read above names the capability this write needs, for the same workspace. It is asked for
  // here, after the identity refusal and after the body is parsed, on purpose: an anonymous caller
  // must be judged by its identity before its parameters are read, and a reviewer who moves this
  // call up to the top of the handler changes which refusal that caller gets.
  requirePrincipal(req, { capability: 'danger.delete-workspace', workspaceId: body.workspaceId })
  // Scheduling a delete is hosted work; the repo refuses it too (SUS-001 rule 7).
  assertHostedWorkAllowed(body.workspaceId)
  return Response.json(scheduleWorkspaceDelete(body))
})

/**
 * GET /api/admin/workspace/delete?workspaceId= : what the danger zone needs to be honest. The
 * workspace's name and state, the delete already inside its grace period if there is one, and the
 * emptiness counts the one-step delete judges. Read only.
 */
export const GET = withRoute(async (req: Request) => {
  // Refuse an anonymous caller for its identity before its parameters are judged.
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  // danger.delete-workspace, not just a session: this read names the workspace and its pending delete.
  requirePrincipal(req, { capability: 'danger.delete-workspace', workspaceId })
  return Response.json({
    workspace: workspaceForAdmin(workspaceId),
    pending: pendingWorkspaceDeletion(workspaceId),
    emptiness: workspaceEmptinessCounts(workspaceId),
  })
})
