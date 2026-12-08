/**
 * POST /api/pages/[id]/duplicate?workspaceId= { withChildren?, targetParentId?, copyWord? }
 * duplicate a page (spec 04.40 PGS-510, PGS-514). The copy goes after the original unless a target
 * is chosen; the person duplicating is the principal. Answers 201 { pageId, title, copied }.
 * Refusals carry a code: 404 not-found or target-not-found, 413 too-large (more than 500 pages),
 * 400 too-deep. A failure leaves nothing behind and the source is never changed.
 */
import { z } from 'zod'
import { duplicateStoredPage } from '@learning-hub/db/repos/page-duplicate'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

type IdContext = { params: Promise<{ id: string }> }

function refusal(code: string, status: number): Response {
  return Response.json({ ok: false, code }, { status })
}

const schema = z.object({
  withChildren: z.boolean().optional(),
  targetParentId: z.string().min(1).max(64).nullable().optional(),
  copyWord: z.string().min(1).max(40).optional(),
})
const STATUS = {
  'not-found': 404,
  'target-not-found': 404,
  'too-large': 413,
  'too-deep': 400,
} as const

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  const result = duplicateStoredPage({
    workspaceId,
    pageId: id,
    actorId: principal.actorId,
    withChildren: body.withChildren,
    targetParentId: body.targetParentId,
    copyWord: body.copyWord,
  })
  if (!result.ok) return refusal(result.problem, STATUS[result.problem])
  return Response.json(
    { ok: true, pageId: result.pageId, title: result.title, copied: result.copied },
    { status: 201 },
  )
})
