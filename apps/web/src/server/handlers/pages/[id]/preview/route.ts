/**
 * GET /api/pages/[id]/preview?workspaceId=  the hover preview card for a page (spec 05 KNW-570).
 *
 * The card carries a title, a plain text excerpt of at most 300 characters and up to three tags.
 * A page the caller cannot read answers with the locked state and no title or text, and a page
 * that does not exist (or sits in the trash) answers with the missing state, so a preview never
 * becomes a way to read around page permissions.
 */
import { getStoredPage } from '@learning-hub/db/repos/pages'
import { PageError } from '@learning-hub/core/pages/types'
import {
  pagePreview,
  missingPreview,
  PREVIEW_EXCERPT_MAX,
} from '@learning-hub/core/knowledge/link-preview'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, routeId, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/** The excerpt length a caller may ask for: shorter than the default, never longer. */
function excerptLimit(req: Request): number {
  const raw = new URL(req.url).searchParams.get('max')
  if (raw === null || raw === '') return PREVIEW_EXCERPT_MAX
  const max = Number(raw)
  if (!Number.isInteger(max) || max < 1 || max > PREVIEW_EXCERPT_MAX)
    throw new ApiError(400, 'max must be a whole number between 1 and 300')
  return max
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req, 'content.read')
  const id = await routeId(ctx)
  const max = excerptLimit(req)
  return pageAction(() => {
    let stored
    try {
      stored = getStoredPage(id, workspaceId)
    } catch (err) {
      // A target that does not exist is a card state, not a failed request.
      if (err instanceof PageError && err.code === 'not_found')
        return Response.json({ preview: missingPreview() })
      throw err
    }
    if (stored.page.deletedAt !== null) return Response.json({ preview: missingPreview() })
    return Response.json({
      preview: pagePreview({
        title: stored.page.title,
        markdown: stored.bodyError ? '' : stored.markdown,
        properties: stored.page.properties,
        locked: stored.page.locked,
        max,
      }),
    })
  })
})
