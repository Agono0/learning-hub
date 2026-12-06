/**
 * GET /api/forms/:id/versions — the version history (FFM-008): newest first,
 * each entry carries the field snapshot that submissions of that version
 * were validated against. Restore is a `[~]` gap in this slice.
 */
import { getForm, listFormVersions } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, notFound } from '../../guard'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { id } = formParams(req)
  if (!getForm(id)) return notFound()
  return Response.json({ versions: listFormVersions(id) })
})
