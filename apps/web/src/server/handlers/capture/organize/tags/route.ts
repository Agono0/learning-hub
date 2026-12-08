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
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { tagCounts } from '@learning-hub/core/capture/folders-tags'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['capture.organize', 'capture.read'],
} as const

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
  const principal = requirePrincipal(req, { capability: 'capture.read' })
  return Response.json({ tags: tagCounts(captureOrganizeRepo.listWorkingSet(principal)) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const { action } = await readJson(req, postSchema)
  // A key may arrange the owner's own items, and arranging is reversible. Merging two tags loses
  // the distinction between them and removing one deletes it; neither can be undone, so a key is
  // refused both while a signed-in session keeps them. Giving the destructive pair an ability of
  // their own is a product decision, and until it is taken this is where the line sits.
  if (principal.keyId !== undefined && action.kind !== 'rename') {
    return Response.json(
      { error: 'A key cannot merge or remove tags', code: 'capability_missing' },
      { status: 403 },
    )
  }
  const result = captureOrganizeRepo.changeTag(action)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, ...result.value })
})
