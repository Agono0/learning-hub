/**
 * GET /api/forms/:id/deletion-requests — the owner's task list of
 * submitters who asked for deletion (FRS-006 rule 10).
 */
import { z } from 'zod'
import { listDeletionRequests } from '@learning-hub/db/repos/forms'
import { readQuery, withRoute } from '@/lib/api'
import {} from '@/lib/auth'
import { formInScope, notFound } from '../../guard'

const querySchema = z.object({ status: z.enum(['open', 'deleted', 'declined']).optional() })

export const GET = withRoute(async (req: Request) => {
  const form = formInScope(req, 'content.read')
  if (!form) return notFound()
  const id = form.id
  const { status } = readQuery(req, querySchema)
  return Response.json({ requests: listDeletionRequests(id, status) })
})
