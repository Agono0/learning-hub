/**
 * /api/deletion-requests/[id]/cancel — cancelling inside the grace period (spec 22.17, REL-1903).
 *
 * One action, no reason, nothing lost (rule 3). The request is addressed by its id and the account
 * is read from the session, so a cancel cannot be aimed at someone else's request (rule 5's
 * reasoning, applied to the cancel). A request that is already cancelled or completed is refused
 * rather than silently accepted.
 */
import { cancelDeletionRequest } from '@learning-hub/db/repos/account-deletion'
import { withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

export const POST = withRoute(
  async (req: Request, context: { params: Promise<{ id: string }> }) => {
    const principal = requirePrincipal(req)
    requireKeyHolds(principal, 'content.edit')
    const { id } = await context.params
    const result = cancelDeletionRequest({
      id,
      accountId: principal.actorId,
      at: new Date().toISOString(),
    })
    if (!result.ok) {
      return Response.json(
        {
          ok: false,
          error:
            result.reason === 'not-found'
              ? 'No deletion request of yours has that id.'
              : `That request is already ${result.reason}.`,
          code: result.reason,
        },
        { status: result.reason === 'not-found' ? 404 : 409 },
      )
    }
    return Response.json({ ok: true, request: result.cancelled })
  },
)
