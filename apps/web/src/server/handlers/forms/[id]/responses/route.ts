/**
 * GET /api/forms/:id/responses — the response inbox (FRS-002): cursor
 * paginated with a bounded page size (rule 5, API-003), filterable by
 * status. Values come back with the submission; labels come from the
 * submission's form version (rule 3) on the client side.
 */
import { z } from 'zod'
import { countSubmissions, getForm, listSubmissions } from '@learning-hub/db/repos/forms'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../guard'

const querySchema = z.object({
  status: z.enum(['new', 'read', 'archived']).optional(),
  cursor: z.string().max(300).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  const { status, cursor, limit } = readQuery(req, querySchema)
  const page = listSubmissions(id, { status, cursor, limit })
  // EMB-004 rule 9: single-question answers are counted apart from whole-form
  // responses, and the inbox says so where it shows the numbers. The completion
  // rate a form reports uses the complete count only, so a question answered on
  // someone else's site never reads as a half-finished form.
  return Response.json({
    ...page,
    counts: {
      complete: countSubmissions(id, { partial: 'exclude' }),
      partial: countSubmissions(id, { partial: 'only' }),
    },
  })
})
