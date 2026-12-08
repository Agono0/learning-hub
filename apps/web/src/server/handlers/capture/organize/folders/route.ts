/**
 * /api/capture/organize/folders (spec 17.26, MSC-003).
 *
 * GET   -> { root, unfiled }: the folder tree over the working set, with the count of captures
 *         that have no folder.
 * POST  { action } -> { ok, affected }: move a folder subtree (`{ kind: 'move', from, to }`,
 *         `bio` to `life` moves `bio/unit 1` to `life/unit 1`) or dissolve one
 *         (`{ kind: 'dissolve', folder' }`, the captures become unfiled, none are deleted).
 *         400 for a bad name, too-deep nesting or a move into itself.
 * PATCH { ids, folder } -> { ok, moved }: set the folder of the listed captures; null unfiles.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { buildFolderTree } from '@learning-hub/core/capture/folders-tags'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const postSchema = z.object({
  action: z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('move'),
      from: z.string().min(1).max(400),
      to: z.string().min(1).max(400),
    }),
    z.object({ kind: z.literal('dissolve'), folder: z.string().min(1).max(400) }),
  ]),
})

const patchSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(500),
  folder: z.string().max(400).nullable(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  return Response.json(buildFolderTree(captureOrganizeRepo.listWorkingSet(principal)))
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.organize' })
  const { action } = await readJson(req, postSchema)
  const result = captureOrganizeRepo.changeFolder(action)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, ...result.value })
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.organize' })
  const { ids, folder } = await readJson(req, patchSchema)
  return Response.json({ ok: true, moved: captureOrganizeRepo.setFolder(ids, folder) })
})
