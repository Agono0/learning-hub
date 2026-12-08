/**
 * POST /api/links/ambiguous/resolve?workspaceId=  { sourcePageId, blockId, runIndex, title, targetPageId }
 * Bind an ambiguous link to the page the author picks (spec 05 KNW-247). 400 when the pick is not
 * one of the candidates, 409 when the source page is locked, 400 when the link changed since the
 * list was loaded. The owner comes from the session, never from the body.
 */
import { z } from 'zod'
import { bindStoredAmbiguousLink } from '@learning-hub/db/repos/link-ambiguity'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const bodySchema = z
  .object({
    sourcePageId: z.string().min(1).max(64),
    blockId: z.string().min(1).max(64),
    runIndex: z.number().int().min(0).max(100_000),
    title: z.string().min(1).max(4096),
    targetPageId: z.string().min(1).max(64),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.edit')
  const body = await readJson(req, bodySchema)
  return pageAction(() => Response.json(bindStoredAmbiguousLink(workspaceId, body)))
})
