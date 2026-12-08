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
  applyPageBlockOps,
  copyStoredPageBlock,
  deletePageBlocks,
  enterChecklistPageItem,
  getPageTree,
  moveChecklistPageItem,
  readPageBlocks,
  restorePageBlocks,
  setChecklistPageItemChecked,
  toggleChecklistPageItem,
  updatePageBlock,
  type PageBlockOp,
} from '@learning-hub/db/repos/blocks'
import { recordBlockEdits } from '@learning-hub/db/repos/page-unread'
import { getStoredPage } from '@learning-hub/db/repos/pages'
import {
  BlockOpError,
  ChecklistLimitError,
  isDeleteBlocked,
  newBlockId,
  toBlockMap,
  textToRuns,
} from '@learning-hub/core/blocks/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { appendPageAudit } from '@learning-hub/db/repos/page-audit'
import { pageAction, pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

type Context = { params: Promise<{ id: string }> }

/**
 * The page guards both verbs share: a locked page takes no write (409), a trashed page is missing
 * (404) and an imported note snapshot stays read-only (400). POST and PATCH answer identically, so
 * a caller cannot reach a locked page through the other verb.
 */
function assertPageWritable(detail: ReturnType<typeof getStoredPage>): void {
  if (detail.page.locked) throw new ApiError(409, 'This page is locked')
  if (detail.page.deletedAt !== null) throw new ApiError(404, 'Page not found')
  if (detail.legacyNoteId !== null)
    throw new ApiError(400, 'Imported note snapshots are read-only; edit the original note')
}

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
  z
    .object({
      op: z.literal('block.deleteMany'),
      ids: z.array(z.string().min(1).max(64)).min(1).max(2000),
    })
    .strict(),
  z
    .object({
      op: z.literal('block.restoreMany'),
      ids: z.array(z.string().min(1).max(64)).min(1).max(2000),
    })
    .strict(),
  z
    .object({
      op: z.literal('block.lock'),
      blockId: z.string().min(1).max(64),
      locked: z.boolean(),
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

/**
 * Note who edited a block, so the unread markers on a page can tell another member's change from the
 * reader's own (spec 09 COL-1150 rule 3). A failure here must never fail the edit itself.
 */
function recordEdit(pageId: string, blockIds: string[], actorId: string): void {
  try {
    recordBlockEdits({ pageId, blockIds, principalId: actorId })
  } catch {
    // The edit landed; a missing edit row only makes a marker slightly conservative.
  }
}

/** A block error is the user's answer, not a crash: one line, with the code the UI keys off. */
function blockError(error: unknown): never {
  // The checklist cap comes from core, so both refusals map to one answer the UI can key off.
  if (error instanceof ChecklistLimitError)
    throw new ApiError(409, error.message, { code: error.code })
  if (error instanceof BlockLimitError)
    throw new ApiError(400, error.message, {
      code: error.code,
    })
  if (error instanceof BlockOpError && error.code === 'locked')
    throw new ApiError(409, error.message, { code: 'block_locked' })
  if (error instanceof BlockOpError)
    throw new ApiError(error.code === 'not-found' ? 404 : 400, error.message, { code: error.code })
  throw error
}

export const GET = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: a reader with any page role reads the blocks; pageScope decides.
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.read')
  return pageAction(() => {
    // Scope first: a page outside this workspace answers 404 and never reveals its blocks.
    const detail = getStoredPage(id, workspaceId)
    return Response.json({ blocks: getPageTree(detail.page.id) })
  })
})

export const POST = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: an editor writes blocks, and the audit row carries the editor's own actor id.
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.edit')
  const input = await readJson(req, body)
  return pageAction(() => {
    const detail = getStoredPage(id, workspaceId)
    assertPageWritable(detail)
    const pageId = detail.page.id
    const tree = () => getPageTree(pageId)
    const itemId = 'itemId' in input ? input.itemId : null
    if (itemId !== null) {
      const tree = getPageTree(pageId)
      const item = tree.find((block) => block.id === itemId && block.type === 'to_do')
      const parent = item && tree.find((block) => block.id === item.parentId)
      if (!item || parent?.type !== 'checklist') throw new ApiError(404, 'Checklist item not found')
      // A locked block takes no edit (DSG-15001.4); a plain refusal, nothing else changes.
      if (input.op === 'checklist.text' && item.props.locked === true)
        throw new ApiError(409, 'This block is locked', { code: 'block_locked' })
    }
    try {
      switch (input.op) {
        case 'block.copy':
          return Response.json(
            copyStoredPageBlock(workspaceId, pageId, input.rootId, input.targetPageId, {
              newId: newBlockId,
            }),
          )
        case 'block.deleteMany': {
          // DSG-15401: every selected block goes in one transaction, a locked one stays, and an
          // id the page does not hold answers 404 before anything is removed.
          const blocks = tree()
          const live = new Map(blocks.map((block) => [block.id, block]))
          const ids = [...new Set(input.ids)]
          for (const blockId of ids)
            if (!live.has(blockId)) throw new ApiError(404, 'Block not found')
          const map = toBlockMap(blocks)
          const keptLockedIds = ids.filter((blockId) => isDeleteBlocked(map, blockId))
          const doomed = ids.filter((blockId) => !keptLockedIds.includes(blockId))
          deletePageBlocks(pageId, doomed)
          const after = new Set(getPageTree(pageId).map((block) => block.id))
          return Response.json({
            deletedIds: doomed.filter((blockId) => !after.has(blockId)),
            keptLockedIds,
          })
        }
        case 'block.restoreMany': {
          // DSG-15402: the soft delete kept each block's id, place and content, so a restore
          // only clears the mark, in one transaction. A block that is already live stays as it is.
          const all = new Map(getPageTree(pageId, { includeDeleted: true }).map((b) => [b.id, b]))
          const ids = [...new Set(input.ids)]
          for (const blockId of ids)
            if (!all.has(blockId)) throw new ApiError(404, 'Block not found')
          const toRestore = ids.filter((blockId) => all.get(blockId)?.deletedAt !== null)
          restorePageBlocks(pageId, toRestore)
          return Response.json({ restoredIds: toRestore })
        }
        case 'block.lock': {
          // DSG-15000: the flag rides in block props. Locking or unlocking changes nothing else.
          if (!tree().some((block) => block.id === input.blockId))
            throw new ApiError(404, 'Block not found')
          {
            const changed = updatePageBlock(pageId, input.blockId, {
              props: { locked: input.locked },
            })
            recordEdit(pageId, [input.blockId], principal.actorId)
            return Response.json({ changed })
          }
        }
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
        case 'checklist.text': {
          const changed = updatePageBlock(pageId, input.itemId, { text: textToRuns(input.text) })
          recordEdit(pageId, [input.itemId], principal.actorId)
          return Response.json({ changed })
        }
        case 'checklist.move':
          return Response.json({
            changed: moveChecklistPageItem(pageId, input.itemId, input.toIndex),
          })
      }
      throw new ApiError(400, 'Unknown block operation')
    } catch (error) {
      blockError(error)
    }
  }).then((response) => {
    // LH-AUTH: the write succeeded, so the page audit log records who made it. Blocks carry no
    // author of their own, and the audit row is the one place a member's edit is attributed.
    appendPageAudit({
      workspaceId,
      pageId: id,
      action: 'edit',
      actorId: principal.actorId,
      // LH-AUTH: one row per request, carrying how much changed. A row that says only
      // "blocks" cannot answer whether that was one block or two hundred.
      detail: `blocks: 1 op (${input.op})`,
    })
    return response
  })
})

/**
 * The generic block ops (the editor cycle, BLK-001..BLK-008). One ordered list per request, so a
 * multi-block gesture is a single round trip and the answer is the tree after the last op, deleted
 * blocks included because restore needs them.
 */
const runSchema = z
  .object({
    t: z.string().max(100_000),
    m: z.record(z.string(), z.boolean()).optional(),
    ref: z.record(z.string(), z.unknown()).optional(),
  })
  .strict()

const runsSchema = z.array(runSchema).max(5_000)

const blockOpSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('insert'),
      id: z.string().optional(),
      parentId: z.string().nullable().optional(),
      index: z.number().int().min(0).optional(),
      type: z.string().min(1).max(80),
      text: runsSchema.optional(),
      props: z.unknown().optional(),
      dir: z.enum(['auto', 'ltr', 'rtl']).optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('update'),
      id: z.string().min(1),
      text: runsSchema.optional(),
      props: z.unknown().optional(),
      dir: z.enum(['auto', 'ltr', 'rtl']).optional(),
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

const opsBody = z.object({ ops: z.array(blockOpSchema).min(1).max(200) }).strict()

/** PATCH: `{ ops: [...] }` applied in order, answering with the resulting tree. */
export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  // LH-AUTH: an editor writes blocks, and the audit row carries the editor's own actor id.
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const workspaceId = pageScope(req, 'content.edit')
  const input = await readJson(req, opsBody)
  return pageAction(() => {
    const detail = getStoredPage(id, workspaceId)
    assertPageWritable(detail)
    const pageId = detail.page.id
    try {
      // One call, one transaction: every op sees the tree the previous one left, and a refusal
      // anywhere leaves the page exactly as it was.
      // The wire schema keeps runs loose so a client cannot smuggle a richer object through, and
      // the repo takes the core run type; they agree on everything the schema lets past.
      applyPageBlockOps(pageId, input.ops as unknown as PageBlockOp[])
      return Response.json({ blocks: readPageBlocks(pageId) })
    } catch (error) {
      blockError(error)
    }
  }).then((response) => {
    // LH-AUTH: the write succeeded, so the page audit log records who made it. Blocks carry no
    // author of their own, and the audit row is the one place a member's edit is attributed.
    appendPageAudit({
      workspaceId,
      pageId: id,
      action: 'edit',
      actorId: principal.actorId,
      detail: `blocks: ${input.ops.length} ${input.ops.length === 1 ? 'op' : 'ops'}`,
    })
    return response
  })
})
