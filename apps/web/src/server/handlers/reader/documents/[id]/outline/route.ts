/**
 * /api/reader/documents/:documentId/outline (spec 18/02 PDF-004; migration 411).
 *
 * GET -> { outline }: the tree the file carried at ingest, or null when it had none. The tree is read
 *      only; the reader adds its own bookmarks beside it rather than editing it.
 * PUT { nodes, pageCount? } -> { ok, outline }: store the extracted tree. Ingest calls this; re-ingesting
 *      replaces the tree instead of stacking a second one.
 *
 * A member session is admitted and the row decides: `sourceFor` checks the caller's seat and role
 * in the source's workspace. The outline is read with `content.read` and written with
 * `content.edit`.
 */
import { z } from 'zod'
import * as readingStateRepo from '@learning-hub/db/repos/reading-state'
import type { OutlineNode } from '@learning-hub/core/pdf/outline'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../../../../reading/guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read', 'reading.read', 'reading.write'],
} as const

const noStore = { 'cache-control': 'no-store' }

const nodeSchema: z.ZodType<OutlineNode> = z.lazy(() =>
  z.object({
    title: z.string().min(1).max(300),
    page: z.number().int().min(1).max(1000000).optional(),
    children: z.array(nodeSchema).max(500).optional(),
  }),
)

function countNodes(nodes: readonly OutlineNode[]): number {
  let total = 0
  for (const node of nodes) total += 1 + (node.children ? countNodes(node.children) : 0)
  return total
}

const putSchema = z.object({
  nodes: z
    .array(nodeSchema)
    .max(500)
    .refine((nodes) => countNodes(nodes) <= 5000, 'outline is too large'),
  pageCount: z.number().int().min(1).max(1000000).nullable().optional(),
})

type Ctx = { params: Promise<{ id: string }> }

function documentIdOf(raw: string): number {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0)
    throw new ApiError(400, 'Invalid documentId', undefined, 'bad_document')
  return id
}

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'reading.read', allowMember: true })
  const { id: documentId } = await ctx.params
  const id = documentIdOf(documentId)
  sourceFor(principal, id, 'content.read')
  return Response.json({ outline: readingStateRepo.getOutline(id) }, { headers: noStore })
})

export const PUT = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'reading.write' })
  const { id: documentId } = await ctx.params
  const id = documentIdOf(documentId)
  sourceFor(principal, id, 'content.edit')
  const body = await readJson(req, putSchema)
  const outline = readingStateRepo.saveOutline({
    documentId: id,
    nodes: body.nodes,
    pageCount: body.pageCount ?? null,
  })
  return Response.json({ ok: true, outline }, { headers: noStore })
})
