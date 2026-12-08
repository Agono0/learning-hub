/**
 * POST /api/mentions/ignore?workspaceId=  { sourcePageId, targetPageId, scope, matchText? }
 * Hide one unlinked mention (scope `match`, remembered by source, target and folded text) or every
 * future match of a title on the page (scope `target`), spec 05 KNW-311 rules 4 and 5.
 */
import { z } from 'zod'
import { ignoreMention } from '@learning-hub/db/repos/link-analytics'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guard, pageScope } from '../../links/_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const bodySchema = z
  .object({
    sourcePageId: z.string().min(1).max(64),
    targetPageId: z.string().min(1).max(64),
    scope: z.enum(['match', 'target']),
    matchText: z.string().max(500).optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.edit')
  const body = await readJson(req, bodySchema)
  return Response.json(
    guard(() => ignoreMention({ workspaceId, actorId: principal.actorId, ...body })),
  )
})
