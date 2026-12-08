/**
 * GET /api/forms/:id/deletion-requests — the owner's task list of
 * submitters who asked for deletion (FRS-006 rule 10).
 */
import { z } from 'zod'
import { listDeletionRequests } from '@learning-hub/db/repos/forms'
import { readQuery, withRoute } from '@/lib/api'
import { formInScope, notFound } from '../../guard'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z.object({ status: z.enum(['open', 'deleted', 'declined']).optional() })

export const GET = withRoute(async (req: Request) => {
  const form = formInScope(req, 'content.read')
  if (!form) return notFound()
  const { status } = readQuery(req, querySchema)
  return Response.json({ requests: listDeletionRequests(form.id, status) })
})
