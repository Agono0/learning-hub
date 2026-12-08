/**
 * GET /api/admin/workspace-rules?workspaceId=&tz= — every workspace rule the settings screens
 * read, from the one function (WS-1): the suspension banner and what still works, what a deleting
 * workspace's public surfaces answer, the coarse member activity marker, and the terms record.
 * Member rows carry the admin fields only, never a study record (LPM-001).
 *
 * POST /api/admin/workspace-rules — the owner's own levers: set the terms, pause the workspace by
 * the owner's request, and lift that pause. A suspension for another reason belongs to an operator
 * or to billing and is refused here.
 */
import { z } from 'zod'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import * as workspaceRulesRepo from '@learning-hub/db/repos/workspace-rules'
import { readJson, readQuery, withRoute, ApiError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { loadWorkspaceRules } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['members.read', 'settings.workspace'],
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  tz: z.string().trim().min(1).max(60).default('UTC'),
})

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('set-terms'),
    workspaceId: z.string().trim().min(1).max(200),
    text: z.string().max(20_000),
  }),
  z.object({ action: z.literal('suspend'), workspaceId: z.string().trim().min(1).max(200) }),
  z.object({ action: z.literal('lift'), workspaceId: z.string().trim().min(1).max(200) }),
])

function seat(workspaceId: string, actorId: string): string {
  const memberId = memberIdForActor(workspaceId, actorId)
  if (!memberId) throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  return memberId
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId, tz } = readQuery(req, querySchema)
  const principal = requirePrincipal(req, { capability: 'members.read', workspaceId })
  const viewerMemberId = seat(workspaceId, principal.actorId)
  return Response.json(loadWorkspaceRules({ workspaceId, viewerMemberId, tz }))
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const principal = requirePrincipal(req, {
    capability: 'settings.workspace',
    workspaceId: body.workspaceId,
  })
  const actorId = seat(body.workspaceId, principal.actorId)
  if (body.action === 'set-terms') {
    return Response.json({
      terms: workspaceRulesRepo.setWorkspaceTerms({
        workspaceId: body.workspaceId,
        actorId,
        text: body.text,
      }),
    })
  }
  if (body.action === 'suspend') {
    return Response.json({
      suspension: workspaceRulesRepo.suspendByOwnerRequest({
        workspaceId: body.workspaceId,
        actorId,
      }),
    })
  }
  workspaceRulesRepo.liftOwnerSuspension({ workspaceId: body.workspaceId, actorId })
  return Response.json({ lifted: true })
})
