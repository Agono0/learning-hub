/**
 * /api/pages/[id]/heading-anchors — heading anchors for one page (spec 05 KNW-680).
 *
 * GET  the anchors of the page's headings: the stable id (from the block id, so a rename keeps
 *      every link), the readable slug, the href and the link text. Anchors are made when asked
 *      for, never up front, and the 201st heading is refused, not truncated.
 * POST { action: 'resolve', anchorId }  the block an anchor opens, for the editor's scroll.
 *
 * The rules are core `knowledge/anchors.ts`; the headings come from the same tree read the
 * `[[Page#` link menu uses, so a link and an anchor can never disagree about what a heading is.
 */
import { z } from 'zod'
import { storedPageAnchors } from '@learning-hub/db/repos/pages'
import {
  anchorFor,
  anchorHref,
  assignAnchors,
  resolveAnchor,
  MAX_ANCHORS_PER_NOTE,
  type HeadingBlock,
} from '@learning-hub/core/knowledge/anchors'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

function headingBlocks(pageId: string, workspaceId: string): HeadingBlock[] {
  return storedPageAnchors(pageId, workspaceId).headings.map((h) => ({
    blockId: h.id,
    text: h.text,
    level: h.level,
  }))
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.read')
    scopedPage(pageId, workspaceId)
    const headings = headingBlocks(pageId, workspaceId)
    const { anchors, refused } = assignAnchors(headings)
    return Response.json({
      anchors: anchors.map((a) => ({
        ...a,
        href: anchorHref({ blockId: a.blockId, text: a.text, level: a.level }),
      })),
      refused,
      limit: MAX_ANCHORS_PER_NOTE,
    })
  })
})

const postSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('resolve'), anchorId: z.string().min(1).max(300) }).strict(),
  z.object({ action: z.literal('href'), blockId: z.string().min(1).max(64) }).strict(),
])

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const body = await readJson(req, postSchema)
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.read')
    scopedPage(pageId, workspaceId)
    const headings = headingBlocks(pageId, workspaceId)
    const { anchors } = assignAnchors(headings)
    if (body.action === 'resolve') {
      const anchor = resolveAnchor(anchors, body.anchorId)
      if (!anchor) return Response.json({ anchor: null }, { status: 404 })
      return Response.json({ anchor })
    }
    const heading = headings.find((h) => h.blockId === body.blockId)
    if (!heading) return Response.json({ href: null }, { status: 404 })
    // A heading past the anchor cap has no anchor id, so a link built from it would be well formed
    // and point at nothing. `assignAnchors` says which blocks it refused; a refused block answers
    // the same 404 an unknown one does (issue #5066).
    if (!anchors.some((a) => a.blockId === body.blockId))
      return Response.json({ href: null }, { status: 404 })
    return Response.json({ href: anchorHref(heading), anchor: anchorFor(heading) })
  })
})
