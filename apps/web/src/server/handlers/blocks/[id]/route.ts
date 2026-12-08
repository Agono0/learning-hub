/**
 * A block's text direction (spec 09 COL-1210).
 *
 * PATCH /api/blocks/[id]?workspaceId=  { pageId, dir }   set the block to auto, ltr or rtl
 *
 * The direction is an ordinary edit, so it merges last writer wins like any other block change and
 * a locked block refuses it. Absent reads as auto, which takes its direction from the block's first
 * strong letter.
 */
import { z } from 'zod'
import { BlockOpError } from '@learning-hub/core/blocks/index'
import { updatePageBlock } from '@learning-hub/db/repos/blocks'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const bodySchema = z
  .object({
    pageId: z.string().min(1).max(128),
    dir: z.enum(['auto', 'ltr', 'rtl']),
  })
  .strict()

/** A block refusal as the status it deserves: a missing block is 404, a locked one 403. */
function blockError(error: BlockOpError): ApiError {
  if (error.code === 'not-found') return new ApiError(404, 'Block not found')
  if (error.code === 'locked')
    return new ApiError(403, 'Block is locked', undefined, 'block.locked')
  return new ApiError(422, 'Block refused', undefined, error.code)
}

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const blockId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.edit')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    scopedPage(input.pageId, workspaceId)
    try {
      const changed = updatePageBlock(input.pageId, blockId, { dir: input.dir })
      return Response.json({ blocks: changed })
    } catch (error) {
      if (error instanceof BlockOpError) throw blockError(error)
      throw error
    }
  })
})
