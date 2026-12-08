/**
 * /api/capture/organize/items (spec 17.26; the organize page's working set).
 *
 * GET -> { items }: every capture that is not discarded and not archived, newest first, with its
 * tags, course, folder and triage state. This is the list the organize page selects from.
 */
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  return Response.json({ items: captureOrganizeRepo.listWorkingSet(principal) })
})
