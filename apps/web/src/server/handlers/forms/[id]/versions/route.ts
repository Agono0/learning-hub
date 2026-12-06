/**
 * GET /api/forms/:id/versions — the version history (FFM-008): newest first,
 * each entry carries the field snapshot that submissions of that version
 * were validated against. Restore is a `[~]` gap in this slice.
 */
import { listFormVersions } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import {} from '@/lib/auth'
import { formInScope, notFound } from '../../guard'

export const GET = withRoute(async (req: Request) => {
  const form = formInScope(req, 'content.read')
  if (!form) return notFound()
  const id = form.id
  return Response.json({ versions: listFormVersions(id) })
})
