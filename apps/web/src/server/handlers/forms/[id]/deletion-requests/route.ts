/**
 * GET /api/forms/:id/deletion-requests — the owner's task list of
 * submitters who asked for deletion (FRS-006 rule 10).
 */
import { z } from 'zod'
import { getForm, listDeletionRequests } from '@learning-hub/db/repos/forms'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../guard'

const querySchema = z.object({ status: z.enum(['open', 'deleted', 'declined']).optional() })

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  const { status } = readQuery(req, querySchema)
  return Response.json({ requests: listDeletionRequests(id, status) })
})
