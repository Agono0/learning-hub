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
  appendChecklistPageItem,
  enterChecklistPageItem,
  copyStoredPageBlock,
  getPageTree,
  getStoredPage,
  moveChecklistPageItem,
  setChecklistPageItemChecked,
  toggleChecklistPageItem,
  updatePageBlock,
} from '@learning-hub/db'
import {
  BlockOpError,
  ChecklistLimitError,
  newBlockId,
  textToRuns,
} from '@learning-hub/core/blocks/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../route'

type Context = { params: Promise<{ id: string }> }

/** One item is a line of words, so a generous cap is still a line. */
const MAX_ITEM_CHARS = 2000

const body = z.discriminatedUnion('op', [
  z
    .object({
      op: z.literal('block.copy'),
      rootId: z.string().min(1).max(64),
      targetPageId: z.string().min(1).max(64),
    })
    .strict(),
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
  z
    .object({
      op: z.literal('checklist.move'),
      itemId: z.string().min(1).max(64),
      toIndex: z.number().int().min(0).max(1000),
    })
    .strict(),
])

/** A block error is the user's answer, not a crash: one line, with the code the UI keys off. */
function blockError(error: unknown): never {
  // The checklist cap comes from core, so both refusals map to one answer the UI can key off.
  if (error instanceof ChecklistLimitError)
    throw new ApiError(409, error.message, { code: error.code })
  if (error instanceof BlockLimitError)
    throw new ApiError(400, error.message, {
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
    const detail = getStoredPage(id, workspaceId)
    return Response.json({ blocks: getPageTree(detail.page.id) })
  })
})

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  const workspaceId = pageScope(req)
  const input = await readJson(req, body)
  return pageAction(() => {
    const detail = getStoredPage(id, workspaceId)
    if (detail.page.locked) throw new ApiError(409, 'This page is locked')
    if (detail.page.deletedAt !== null) throw new ApiError(404, 'Page not found')
    if (detail.legacyNoteId !== null)
      throw new ApiError(400, 'Imported note snapshots are read-only; edit the original note')
    const pageId = detail.page.id
    const itemId = 'itemId' in input ? input.itemId : null
    if (itemId !== null) {
      const tree = getPageTree(pageId)
      const item = tree.find((block) => block.id === itemId && block.type === 'to_do')
      const parent = item && tree.find((block) => block.id === item.parentId)
      if (!item || parent?.type !== 'checklist') throw new ApiError(404, 'Checklist item not found')
    }
    try {
      switch (input.op) {
        case 'block.copy':
          return Response.json(
            copyStoredPageBlock(workspaceId, pageId, input.rootId, input.targetPageId, {
              newId: newBlockId,
            }),
          )
        case 'checklist.append':
          return Response.json({
            changed: appendChecklistPageItem(pageId, {
              id: input.id,
              checklistId: input.checklistId,
              text: input.text,
            }),
          })
        case 'checklist.enter': {
          const { changed, nextItemId } = enterChecklistPageItem(pageId, {
            itemId: input.itemId,
            id: input.id,
          })
          return Response.json({ changed, nextItemId })
        }
        case 'checklist.toggle':
          return Response.json({ changed: toggleChecklistPageItem(pageId, input.itemId) })
        case 'checklist.set':
          return Response.json({
            changed: setChecklistPageItemChecked(pageId, input.itemId, input.checked),
          })
        case 'checklist.text':
          return Response.json({
            changed: updatePageBlock(pageId, input.itemId, { text: textToRuns(input.text) }),
          })
        case 'checklist.move':
          return Response.json({
            changed: moveChecklistPageItem(pageId, input.itemId, input.toIndex),
          })
      }
      throw new ApiError(400, 'Unknown block operation')
    } catch (error) {
      blockError(error)
    }
  })
})
