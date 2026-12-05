/**
 * POST /api/pages/[id]/access-requests/[requestId]/decide?workspaceId=  { approve, level? }
 *   The first decision closes the request for every other manager. Approving writes the direct
 *   share row at the approver's level, so the person can open the page straight away (PGS-323).
 */
import { z } from 'zod'
import { decideAccessRequest, getAccessRequest, setPageGrant } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { conflict, notFound, pageAction, pageScope } from '../../../../_collab'

type Context = { params: Promise<{ id: string; requestId: string }> }

const bodySchema = z
  .object({
    approve: z.boolean(),
    level: z.enum(['full', 'edit', 'comment', 'view']).optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id: pageId, requestId } = await ctx.params
  // LH-AUTH: deciding writes a direct share row on the page, so it takes the capability that governs
  // granting access (the list route asks the same), not a read. A viewer holds `content.read` and
  // could otherwise approve their own request at any level.
  pageScope(req, 'sharing.invite')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    const request = getAccessRequest(requestId)
    if (!request || request.pageId !== pageId) notFound('Access request')
    const decided = decideAccessRequest({
      id: requestId,
      approverId: principal.actorId,
      approve: input.approve,
    })
    if (!decided) conflict('access.request.closed')
    if (decided.state === 'approved') {
      setPageGrant({ pageId, principalId: decided.userId, level: input.level ?? decided.level })
    }
    return Response.json({ request: decided })
  })
})
