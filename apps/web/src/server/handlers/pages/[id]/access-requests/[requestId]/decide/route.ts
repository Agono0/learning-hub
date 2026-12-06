/**
 * POST /api/pages/[id]/access-requests/[requestId]/decide?workspaceId=  { approve, level? }
 *   The first decision closes the request for every other manager. Approving writes the direct
 *   share row at the approver's level, so the person can open the page straight away (PGS-323).
 */
import { z } from 'zod'
import { decideAccessRequest, getAccessRequest } from '@learning-hub/db/repos/access-requests'
import { pageAccessFor } from '@learning-hub/db/repos/page-access'
import { setPageGrant } from '@learning-hub/db/repos/page-permissions'
import { checkGrantCeiling } from '@learning-hub/core/access/ceiling'
import { grantRoleForLevel } from '@learning-hub/core/access/grant-role'
import { resolveRoleCapabilities } from '@learning-hub/core/workspace/capabilities'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { conflict, notFound, pageAction, pageScope, refuse } from '../../../../_collab'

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
  const workspaceId = pageScope(req, 'sharing.invite')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    const request = getAccessRequest(requestId)
    if (!request || request.pageId !== pageId) notFound('Access request')
    // PRM-107: an approver may grant only a role at or below their own on this page. Without this an
    // editor (who holds sharing.invite) could approve at `full`, which stores the admin role.
    if (input.approve) {
      const access = pageAccessFor({ pageId, workspaceId, principalId: principal.actorId })
      const actorRole = typeof access === 'string' || access.role === null ? null : access.role
      const ceiling = checkGrantCeiling({
        actorRole,
        actorCapabilities: actorRole ? resolveRoleCapabilities({ baseRole: actorRole }) : [],
        actorIsServiceToken: false,
        targetRole: grantRoleForLevel(input.level ?? request.level),
        existingRole: null,
      })
      if (!ceiling.ok) refuse('access.grant.ceiling')
    }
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
