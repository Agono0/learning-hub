/**
 * POST /api/forms/submission/:token/deletion-request (FRS-006 rule 10): the
 * submitter, holding the confirmation token, asks the owner to delete their
 * response. It lands as an open request for the owner; nothing is deleted
 * here. A repeat while one is open returns the same request.
 */
import { requestDeletion } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import { notFound, segmentAfter } from '../../../guard'

export const access = { public: true, scope: 'possession' } as const

export const POST = withRoute(async (req: Request) => {
  const request = requestDeletion(segmentAfter(req, 'submission'))
  if (!request) return notFound()
  return Response.json({ requestId: request.id, status: request.status }, { status: 202 })
})
