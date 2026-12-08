/**
 * POST /api/pages/:id/mentions/link-all?workspaceId=  { items: [{ blockId, index, match }] }
 * "Link all": every listed mention of this page becomes a link in one transaction, so a person
 * confirms once and undoes once (spec 05 KNW-311 rule 2). One history version per source page, and
 * the answer carries how many linked and why each skipped mention was left alone (rule 7). A locked
 * or imported source page and a mention whose text moved are skipped, never a reason to fail the run.
 */
import { z } from 'zod'
import { linkStoredMentions } from '@learning-hub/db/repos/page-graph'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

type Context = { params: Promise<{ id: string }> }

/** The list a person sees is capped, so one confirmation cannot become an unbounded write. */
const MAX_LINK_ALL = 50

const body = z
  .object({
    items: z
      .array(
        z
          .object({
            blockId: z.string().min(1).max(64),
            index: z.number().int().min(0).max(1_000_000),
            match: z.string().min(1).max(500),
          })
          .strict(),
      )
      .min(1)
      .max(MAX_LINK_ALL),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.edit')
  const input = await readJson(req, body)
  return pageAction(() => Response.json(linkStoredMentions(workspaceId, id, input.items)))
})
