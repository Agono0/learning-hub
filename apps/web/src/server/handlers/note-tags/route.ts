import { z } from 'zod'
import {
  listPagesByTag,
  listTagTree,
  rebuildWorkspaceTags,
  renameWorkspaceTag,
} from '@learning-hub/db/repos/note-system'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

/**
 * /api/note-tags (workspace scoped like every page route)
 * GET                       the tag tree: each tag with its own and nested page counts
 * GET ?tag=a/b[&nested=0]   the pages that carry a tag (nested tags count unless nested=0)
 * POST { action: 'rebuild' } rebuild the whole tag index from the page bodies and properties
 * PATCH { from, to }         rename a tag and the tags below it in every page, text and tags
 *                           property; renaming onto an existing tag merges them. Locked pages
 *                           are skipped and counted in the reply.
 */
export const GET = withRoute(async (req: Request) =>
  pageAction(() => {
    const scope = pageScope(req, 'content.edit')
    const url = new URL(req.url)
    const tag = url.searchParams.get('tag')
    if (tag !== null)
      return Response.json({
        pages: listPagesByTag(scope, tag, {
          includeNested: url.searchParams.get('nested') !== '0',
        }),
      })
    return Response.json({ tree: listTagTree(scope) })
  }),
)
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  await readJson(req, z.object({ action: z.literal('rebuild') }).strict())
  return pageAction(() =>
    Response.json({ indexed: rebuildWorkspaceTags(pageScope(req, 'content.edit')) }),
  )
})
export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(
    req,
    z.object({ from: z.string().max(200), to: z.string().max(200) }).strict(),
  )
  return pageAction(() =>
    Response.json(renameWorkspaceTag(pageScope(req, 'content.edit'), body.from, body.to)),
  )
})
