/**
 * Link types and link context on this page's links (spec 05 KNW-180, KNW-181).
 *
 * GET   /api/pages/[id]/link-annotations?workspaceId=          the annotations that exist
 * PATCH /api/pages/[id]/link-annotations?workspaceId=          { sourceBlockId, occurrence,
 *        targetPageId?, type?, context? }  set a type, a context line, or both
 */
import { z } from 'zod'
import { LINK_TYPES, MAX_LINK_CONTEXT } from '@learning-hub/core/pages/index'
import {
  listLinkAnnotations,
  LinkAnnotationError,
  setLinkAnnotation,
} from '@learning-hub/db/repos/page-link-annotations'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const body = z
  .object({
    sourceBlockId: z.string().min(1),
    occurrence: z.coerce.number().int().min(0),
    targetPageId: z.string().nullable().optional(),
    type: z.string().optional(),
    context: z.string().max(4000).nullable().optional(),
  })
  .strict()
type Context = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  pageScope(req, 'content.read')
  return Response.json({ annotations: listLinkAnnotations(id) })
})

export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.edit')
  const input = await readJson(req, body)
  try {
    const annotation = setLinkAnnotation({ workspaceId, pageId: id, ...input })
    return Response.json({ annotation })
  } catch (error) {
    if (error instanceof LinkAnnotationError)
      return Response.json(
        { error: error.code, allowed: LINK_TYPES, maxContext: MAX_LINK_CONTEXT },
        // A target page that is not in this workspace answers 404, the same refusal an absent page
        // gives, so the answer cannot be used to learn which page ids exist elsewhere.
        { status: error.code === 'target-not-found' ? 404 : 400 },
      )
    throw error
  }
})
