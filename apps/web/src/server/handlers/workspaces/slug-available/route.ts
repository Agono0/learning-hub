/**
 * GET /api/workspaces/slug-available?slug= — availability for the create
 * screen's slug field (WCR-002, spec 15.12). A slug is available only when
 * no workspace holds it and no live redirect keeps it (rules 2 and 8).
 */
import { z } from 'zod'
import { isSlugAvailable } from '@learning-hub/db/repos/workspace-admin'
import { validateSlug } from '@learning-hub/core/workspace'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

const querySchema = z.object({ slug: z.string().trim().min(1).max(40) })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.workspace' })
  const { slug } = readQuery(req, querySchema)
  const verdict = validateSlug(slug)
  if (!verdict.ok) return Response.json({ slug, available: false, reason: verdict.reason })
  return Response.json({ slug, available: isSlugAvailable(slug) })
})
