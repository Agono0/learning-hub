/**
 * POST /api/forms/:id/rotate-link — rotate the public link (FRS-005 rule
 * 9): the old link stops at once. Labelled as a separate action from
 * reopening (FRS-001 rule 5).
 */
import { getForm, rotateFormLink } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../guard'

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  return Response.json({ publicId: rotateFormLink(id) })
})
