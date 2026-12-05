/**
 * /api/capture/organize/tags (spec 17.26, MSC-004).
 *
 * GET  -> { tags }: every tag on a working-set capture with its count, most used first. This is
 *        the management page's list.
 * POST { action } -> { ok, affected, writes }: rename one tag, merge several into one, or remove
 *        one everywhere. `writes` holds the before and after of every touched capture; keep it
 *        and POST it to ./undo to reverse the change. 400 with the plain-language reason when
 *        the core refuses (empty, too long, duplicate name, unknown tag, over the per-capture
 *        tag cap).
 */
import { z } from 'zod'
import { captureOrganizeRepo } from '@learning-hub/db'
import { tagCounts } from '@learning-hub/core/capture/folders-tags'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const postSchema = z.object({
  action: z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('rename'),
      from: z.string().min(1).max(40),
      to: z.string().min(1).max(40),
    }),
    z.object({
      kind: z.literal('merge'),
      sources: z.array(z.string().min(1).max(40)).min(2).max(20),
      into: z.string().min(1).max(40),
    }),
    z.object({ kind: z.literal('remove'), tag: z.string().min(1).max(40) }),
  ]),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.organize', keySafe: true })
  return Response.json({ tags: tagCounts(captureOrganizeRepo.listWorkingSet()) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.organize', keySafe: true })
  const { action } = await readJson(req, postSchema)
  const result = captureOrganizeRepo.changeTag(action)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, ...result.value })
})
