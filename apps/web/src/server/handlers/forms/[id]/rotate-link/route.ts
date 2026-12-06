/**
 * POST /api/forms/:id/rotate-link — rotate the public link (FRS-005 rule
 * 9): the old link stops at once. Labelled as a separate action from
 * reopening (FRS-001 rule 5).
 */
import { rotateFormLink } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import {} from '@/lib/auth'
import { formInScope, notFound } from '../../guard'

export const POST = withRoute(async (req: Request) => {
  const form = formInScope(req, 'content.edit')
  if (!form) return notFound()
  const id = form.id
  return Response.json({ publicId: rotateFormLink(id) })
})
