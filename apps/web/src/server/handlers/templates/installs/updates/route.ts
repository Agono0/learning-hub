/**
 * /api/templates/installs/updates: what each applied template update did (spec 49, VTB-510).
 *
 * GET `?installId=` lists the copy's update records, newest first, each with the versions it
 * moved between and the conflicts the merge kept for the learner.
 */
import { z } from 'zod'
import { listInstallUpdates } from '@learning-hub/db/repos/template-builder'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({ installId: z.string().min(1).max(120) })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { installId } = readQuery(req, querySchema)
  return Response.json({ updates: listInstallUpdates(installId) })
})
