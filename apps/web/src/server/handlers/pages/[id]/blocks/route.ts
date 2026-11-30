/**
 * Page blocks API (spec 06.97 and the designer slices after it).
 *
 * Only what a checklist needs today: read a page's blocks, add an item, tick an item, edit an
 * item's words. Every write goes through the block repo, so the checklist cap and the one-block
 * per press rule hold on the server too, not just in the component.
 */
import { z } from 'zod'
import {
  BlockLimitError,
  BlockOpError,
  appendChecklistPageItem,
  enterChecklistPageItem,
  getPageTree,
  getStoredPage,
  setChecklistPageItemChecked,
  toggleChecklistPageItem,
  updatePageBlock,
} from '@learning-hub/db'
import { ChecklistLimitError, textToRuns } from '@learning-hub/core/blocks/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../route'

type Context = { params: Promise<{ id: string }> }

/** One item is a line of words, so a generous cap is still a line. */
const MAX_ITEM_CHARS = 2000

const body = z.discriminatedUnion('op', [
  z
    .object({
      op: z.literal('checklist.append'),
      id: z.string().min(1).max(64),
      checklistId: z.string().min(1).max(64),
      text: z.string().max(MAX_ITEM_CHARS).optional(),
    })
    .strict(),
  z.object({ op: z.literal('checklist.toggle'), itemId: z.string().min(1).max(64) }).strict(),
  z
    .object({
      op: z.literal('checklist.enter'),
      itemId: z.string().min(1).max(64),
      id: z.string().min(1).max(64),
    })
    .strict(),
  z
    .object({
      op: z.literal('checklist.set'),
      itemId: z.string().min(1).max(64),
      checked: z.boolean(),
    })
    .strict(),
  z
    .object({
      op: z.literal('checklist.text'),
      itemId: z.string().min(1).max(64),
      text: z.string().max(MAX_ITEM_CHARS),
    })
    .strict(),
])

/** A block error is the user's answer, not a crash: one line, with the code the UI keys off. */
function blockError(error: unknown): never {
  // The checklist cap comes from core, so both refusals map to one answer the UI can key off.
  if (error instanceof ChecklistLimitError)
    throw new ApiError(409, error.message, { code: error.code })
  if (error instanceof BlockLimitError)
    throw new ApiError(error.code === 'checklist-full' ? 409 : 400, error.message, {
      code: error.code,
    })
  if (error instanceof BlockOpError)
    throw new ApiError(error.code === 'not-found' ? 404 : 400, error.message, { code: error.code })
  throw error
}

export const GET = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  const workspaceId = pageScope(req)
  return pageAction(() => {
    // Scope first: a page outside this workspace answers 404 and never reveals its blocks.
    getStoredPage(id, workspaceId)
    return Response.json({ blocks: getPageTree(id) })
  })
})

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  const workspaceId = pageScope(req)
  const input = await readJson(req, body)
  return pageAction(() => {
    getStoredPage(id, workspaceId)
    try {
      switch (input.op) {
        case 'checklist.append':
          return Response.json({
            changed: appendChecklistPageItem(id, {
              id: input.id,
              checklistId: input.checklistId,
              text: input.text,
            }),
          })
        case 'checklist.enter': {
          const { changed, nextItemId } = enterChecklistPageItem(id, {
            itemId: input.itemId,
            id: input.id,
          })
          return Response.json({ changed, nextItemId })
        }
        case 'checklist.toggle':
          return Response.json({ changed: toggleChecklistPageItem(id, input.itemId) })
        case 'checklist.set':
          return Response.json({
            changed: setChecklistPageItemChecked(id, input.itemId, input.checked),
          })
        case 'checklist.text':
          return Response.json({
            changed: updatePageBlock(id, input.itemId, { text: textToRuns(input.text) }),
          })
      }
      throw new ApiError(400, 'Unknown block operation')
    } catch (error) {
      blockError(error)
    }
  })
})
