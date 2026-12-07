/**
 * POST /api/forms/:id/copy — copy a form (FFM-008 rule 1): fields, labels,
 * conditions and settings duplicate; published links and drafts never
 * carry over.
 */
import { copyForm, getForm } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../guard'

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  return Response.json(copyForm(id), { status: 201 })
})
