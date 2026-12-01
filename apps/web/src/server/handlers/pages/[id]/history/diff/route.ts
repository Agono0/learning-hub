import { diffStoredPageVersions } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../route'
import { historyAction, parseVersion } from '../route'

/** `from` is required; without `to` the version is compared with the page body now. */
export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const params = new URL(req.url).searchParams
  const from = parseVersion(params.get('from'))
  const to = params.has('to') ? parseVersion(params.get('to')) : null
  return historyAction(() => Response.json(diffStoredPageVersions(id, pageScope(req), from, to)))
})
