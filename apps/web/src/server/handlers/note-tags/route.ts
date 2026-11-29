import { z } from 'zod'
import { listPagesByTag, listTagTree, rebuildWorkspaceTags } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../pages/route'

/**
 * /api/note-tags (workspace scoped like every page route)
 * GET                       the tag tree: each tag with its own and nested page counts
 * GET ?tag=a/b[&nested=0]   the pages that carry a tag (nested tags count unless nested=0)
 * POST { action: 'rebuild' } rebuild the whole tag index from the page bodies and properties
 */
export const GET = withRoute(async (req: Request) =>
  pageAction(() => {
    const scope = pageScope(req)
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
  await readJson(req, z.object({ action: z.literal('rebuild') }).strict())
  return pageAction(() => Response.json({ indexed: rebuildWorkspaceTags(pageScope(req)) }))
})
