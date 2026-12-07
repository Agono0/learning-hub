/**
 * GET /api/forms/:id/versions — the version history (FFM-008): newest first,
 * each entry carries the field snapshot that submissions of that version
 * were validated against. Restore is a `[~]` gap in this slice.
 */
import { getForm, listFormVersions } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../guard'

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  return Response.json({ versions: listFormVersions(id) })
})
