/**
 * POST /api/forms/:id/copy — copy a form (FFM-008 rule 1): fields, labels,
 * conditions and settings duplicate; published links and drafts never
 * carry over.
 */
import { copyForm } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import {} from '@/lib/auth'
import { formInScope, notFound } from '../../guard'

export const POST = withRoute(async (req: Request) => {
  const form = formInScope(req, 'content.create')
  if (!form) return notFound()
  const id = form.id
  return Response.json(copyForm(id), { status: 201 })
})
