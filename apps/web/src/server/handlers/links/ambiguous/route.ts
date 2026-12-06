/**
 * GET /api/links/ambiguous?workspaceId=&pageId=  title links that two live pages answer to, with
 * both candidates (spec 05 KNW-247). `pageId` narrows the list to links written in one page.
 */
import { storedAmbiguousLinks } from '@learning-hub/db/repos/link-ambiguity'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../pages/_collab'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const pageId = new URL(req.url).searchParams.get('pageId') ?? undefined
  return pageAction(() => Response.json({ links: storedAmbiguousLinks(workspaceId, { pageId }) }))
})
