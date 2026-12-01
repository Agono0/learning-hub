/**
 * GET /api/forms/:id/responses — the response inbox (FRS-002): cursor
 * paginated with a bounded page size (rule 5, API-003), filterable by
 * status. Values come back with the submission; labels come from the
 * submission's form version (rule 3) on the client side.
 */
import { z } from 'zod'
import { getForm, listSubmissions } from '@learning-hub/db'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, notFound } from '../../guard'

const querySchema = z.object({
  status: z.enum(['new', 'read', 'archived']).optional(),
  cursor: z.string().max(300).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id } = formParams(req)
  if (!getForm(id)) return notFound()
  const { status, cursor, limit } = readQuery(req, querySchema)
  return Response.json(listSubmissions(id, { status, cursor, limit }))
})
