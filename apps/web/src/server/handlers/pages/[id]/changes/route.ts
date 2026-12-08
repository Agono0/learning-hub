/**
 * The "since you last viewed" banner (spec 04.39 PGS-500 and PGS-503).
 *
 * GET  /api/pages/:id/changes?workspaceId=&locale=&arabicIndicDigits=
 *      what this person missed: the counts stored with each version after their last view, the
 *      sentence built from them, and whether the banner should show at all. The rules are in
 *      `@learning-hub/core/pages/change-digest`; this route only names the reader and the locale.
 * POST /api/pages/:id/changes  {"action":"dismiss"}
 *      hide the banner for this person until a newer change lands. Never for anyone else.
 */
import { z } from 'zod'
import {
  dismissPageChangeBanner,
  storedPageChangeDigest,
} from '@learning-hub/db/repos/page-change-digest'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

type Context = { params: Promise<{ id: string }> }

const query = z
  .object({
    workspaceId: z.string().optional(),
    locale: z.enum(['en', 'ar']).optional(),
    /** The digit preference, which only Arabic uses; '1' writes Arabic-Indic digits. */
    arabicIndicDigits: z.enum(['0', '1']).optional(),
  })
  .strict()

const body = z.object({ action: z.literal('dismiss') }).strict()

export const GET = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const { locale, arabicIndicDigits } = readQuery(req, query)
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.read')
    return Response.json(
      storedPageChangeDigest({
        pageId: id,
        workspaceId,
        principalId: principal.actorId,
        // A server answer has no reader to ask and no stored setting of its own, so a request that
        // names no locale is answered in English. The page sends the locale it is showing (#5127
        // decided this one rather than blanket-changing it).
        locale: locale ?? 'en',
        arabicIndicDigits: arabicIndicDigits === '1',
      }),
    )
  })
})

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  readQuery(req, query)
  await readJson(req, body)
  return pageAction(() => {
    const workspaceId = pageScope(req, 'content.read')
    return Response.json({
      ok: true,
      ...dismissPageChangeBanner({ pageId: id, workspaceId, principalId: principal.actorId }),
    })
  })
})
