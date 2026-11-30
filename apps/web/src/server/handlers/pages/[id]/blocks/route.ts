import { z } from 'zod'
import {
  BlockLimitError,
  convertPageBlock,
  deletePageBlock,
  getStoredPage,
  insertPageBlock,
  movePageBlock,
  readPageBlocks,
  restorePageBlock,
  updatePageBlock,
} from '@learning-hub/db'
import { BlockOpError, newBlockId, type Runs } from '@learning-hub/core/blocks/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../route'

/**
 * Block tree of one page (spec 02, BLK-001..BLK-008). The block model, the rows and the tree
 * operations already shipped in core and in `packages/db/src/repos/blocks.ts`; this route is the
 * HTTP surface the editing UI needs, and the first caller of those operations outside tests.
 *
 * The page is resolved through `getStoredPage` first, so a page outside the requested workspace is
 * a 404 and never a block read. Every operation goes through the repo's own transaction, so a
 * refused op leaves the page as it was; a batch applies in order and the response is the resulting
 * tree, deleted blocks included, because restore needs them.
 */

const runSchema = z
  .object({
    t: z.string().max(100_000),
    m: z.record(z.string(), z.boolean()).optional(),
    ref: z.record(z.string(), z.unknown()).optional(),
  })
  .strict()

const textSchema = z.array(runSchema).max(5_000)

const opSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('insert'),
      id: z.string().optional(),
      parentId: z.string().nullable().optional(),
      index: z.number().int().min(0).optional(),
      type: z.string().min(1).max(80),
      text: textSchema.optional(),
      props: z.unknown().optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('update'),
      id: z.string().min(1),
      text: textSchema.optional(),
      props: z.unknown().optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('move'),
      id: z.string().min(1),
      parentId: z.string().nullable(),
      index: z.number().int().min(0),
    })
    .strict(),
  z
    .object({
      kind: z.literal('convert'),
      id: z.string().min(1),
      type: z.string().min(1).max(80),
      props: z.unknown().optional(),
    })
    .strict(),
  z.object({ kind: z.literal('delete'), id: z.string().min(1) }).strict(),
  z.object({ kind: z.literal('restore'), id: z.string().min(1) }).strict(),
])

const patchSchema = z.object({ ops: z.array(opSchema).min(1).max(200) }).strict()

type Op = z.infer<typeof opSchema>
type Context = { params: Promise<{ id: string }> }

/** Block errors keep their code; page errors go through the shared page mapping. */
export async function blockAction<T>(fn: () => T | Promise<T>): Promise<T> {
  try {
    return await pageAction(fn)
  } catch (error) {
    if (error instanceof BlockLimitError)
      throw new ApiError(409, error.message, { code: error.code })
    if (error instanceof BlockOpError)
      throw new ApiError(
        error.code === 'not-found'
          ? 404
          : error.code === 'exists' || error.code === 'cycle'
            ? 409
            : 400,
        error.message,
        { code: error.code },
      )
    throw error
  }
}

/** Apply one operation to the page and return the resulting tree. */
export function applyBlockOp(pageId: string, op: Op) {
  switch (op.kind) {
    case 'insert':
      return insertPageBlock({
        id: op.id ?? newBlockId(),
        pageId,
        type: op.type,
        parentId: op.parentId ?? null,
        index: op.index,
        text: op.text as unknown as Runs | undefined,
        props: op.props,
      })
    case 'update':
      return updatePageBlock(pageId, op.id, {
        text: op.text as unknown as Runs | undefined,
        props: op.props,
      })
    case 'move':
      return movePageBlock(pageId, op.id, op.parentId, op.index)
    case 'convert':
      return convertPageBlock(pageId, op.id, op.type, op.props)
    case 'delete':
      return deletePageBlock(pageId, op.id)
    case 'restore':
      return restorePageBlock(pageId, op.id)
  }
}

/** GET: the page's block tree, tombstones included. */
export const GET = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  return blockAction(() => {
    getStoredPage(id, pageScope(req))
    return Response.json({ blocks: readPageBlocks(id) })
  })
})

/** PATCH: `{ ops: [...] }` applied in order, answering with the resulting tree. */
export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  const body = await readJson(req, patchSchema)
  return blockAction(() => {
    getStoredPage(id, pageScope(req))
    let blocks = readPageBlocks(id)
    for (const op of body.ops) blocks = applyBlockOp(id, op)
    return Response.json({ blocks })
  })
})
