/**
 * GET /api/links/ambiguous?workspaceId=&pageId=  title links that two live pages answer to, with
 * both candidates (spec 05 KNW-247). `pageId` narrows the list to links written in one page.
 */
import { storedAmbiguousLinks } from '@learning-hub/db/repos/link-ambiguity'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, requirePageAccess } from '../../pages/_collab'

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const pageId = new URL(req.url).searchParams.get('pageId') ?? undefined
  // `pageScope` proves the workspace seat, and on a route whose path carries no page that is all it
  // proves: the page this reads is named in the query. Ask the resolver the page routes ask, so a
  // member with no seat on that page is answered 404 instead of its blocks and its titles.
  if (pageId) requirePageAccess(principal, workspaceId, pageId, 'content.read', 'read')
  return pageAction(() => Response.json({ links: storedAmbiguousLinks(workspaceId, { pageId }) }))
})
