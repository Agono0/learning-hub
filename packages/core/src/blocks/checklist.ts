/**
 * Checklist blocks (spec 06.97, DSG-9700..DSG-9704).
 *
 * A checklist is one container block (`checklist`) whose live children are `to_do` items in
 * order. An item is a line of words plus its own `checked` flag, so ticking one item writes
 * one block and nothing else: one press is one undo step (DSG-9700 rule 6), and a tick never
 * touches a neighbour, the block's own words or the page.
 *
 * What a checklist deliberately does not have (DSG-9701, DSG-9704): no day, no habit or task
 * link, no due date, no owner, no priority, no reminder, and no count of ticked items. The
 * item props schema is `checked` alone, so nothing can be stored on an item that would turn
 * it into a task, and no helper here sorts or hides ticked items.
 */
import {
  BlockOpError,
  childrenOf,
  insertBlock,
  moveBlock,
  updateBlock,
  type Block,
  type BlockMap,
  type OpResult,
} from './tree'
import type { BlockRegistry } from './registry'
import { toPlainText, type Runs } from './text'

export const CHECKLIST_TYPE = 'checklist'
export const CHECKLIST_ITEM_TYPE = 'to_do'

/** DSG-9700 rule 5: the block refuses item 101 in one line instead of slowing the page. */
export const CHECKLIST_MAX_ITEMS = 100

export class ChecklistLimitError extends Error {
  readonly code = 'checklist-full' as const
  constructor(message = `a checklist holds at most ${CHECKLIST_MAX_ITEMS} items`) {
    super(message)
    this.name = 'ChecklistLimitError'
  }
}

export interface ChecklistItem {
  id: string
  checked: boolean
  text: Runs
  /** The item's words as plain text, for an input or a label. */
  plain: string
}

function mustItem(blocks: BlockMap, itemId: string): Block {
  const block = blocks.get(itemId)
  if (!block) throw new BlockOpError('not-found', `block not found: ${itemId}`)
  if (block.deletedAt !== null || block.type !== CHECKLIST_ITEM_TYPE)
    throw new BlockOpError('unknown-type', `not a checklist item: ${itemId}`)
  const parent = block.parentId === null ? null : blocks.get(block.parentId)
  if (!parent || parent.type !== CHECKLIST_TYPE || parent.deletedAt !== null)
    throw new BlockOpError('nest-denied', 'item is not inside a live checklist')
  return block
}

function itemOf(block: Block): ChecklistItem {
  return {
    id: block.id,
    checked: block.props.checked === true,
    text: block.text,
    plain: toPlainText(block.text),
  }
}

/** The checklist's items in order (DSG-9700 rule 1). Ticked items stay where they are. */
export function checklistItems(blocks: BlockMap, checklistId: string): ChecklistItem[] {
  return childrenOf(blocks, checklistId)
    .filter((b) => b.type === CHECKLIST_ITEM_TYPE)
    .map(itemOf)
}

export function checklistItemCount(blocks: BlockMap, checklistId: string): number {
  return checklistItems(blocks, checklistId).length
}

/** False once the block holds CHECKLIST_MAX_ITEMS items; the UI shows one line instead of a button. */
export function canAppendChecklistItem(blocks: BlockMap, checklistId: string): boolean {
  return checklistItemCount(blocks, checklistId) < CHECKLIST_MAX_ITEMS
}

/** Append one item at the end of the block. Refused with `ChecklistLimitError` at the cap. */
export function appendChecklistItem(
  registry: BlockRegistry,
  blocks: BlockMap,
  input: { id: string; pageId: string; checklistId: string; text?: Runs; now?: number },
): OpResult {
  const parent = blocks.get(input.checklistId)
  if (!parent) throw new BlockOpError('not-found', `block not found: ${input.checklistId}`)
  if (parent.type !== CHECKLIST_TYPE)
    throw new BlockOpError('unknown-type', `not a checklist: ${input.checklistId}`)
  if (!canAppendChecklistItem(blocks, input.checklistId)) throw new ChecklistLimitError()
  return insertBlock(registry, blocks, {
    id: input.id,
    pageId: input.pageId,
    type: CHECKLIST_ITEM_TYPE,
    parentId: input.checklistId,
    text: input.text,
    now: input.now,
  })
}

/**
 * Set one item's tick. The result holds that one block, so a caller's undo stack gets one entry
 * per press, and editing the words afterwards (a `text` patch through `updateBlock`) keeps it.
 */
export function setChecklistItemChecked(
  registry: BlockRegistry,
  blocks: BlockMap,
  itemId: string,
  checked: boolean,
  now?: number,
): OpResult {
  mustItem(blocks, itemId)
  return updateBlock(registry, blocks, itemId, { props: { checked } }, now)
}

/** Flip one item's tick. Nothing ticks on its own: only a user's press reaches this. */
export function toggleChecklistItem(
  registry: BlockRegistry,
  blocks: BlockMap,
  itemId: string,
  now?: number,
): OpResult {
  const item = mustItem(blocks, itemId)
  return setChecklistItemChecked(registry, blocks, itemId, item.props.checked !== true, now)
}

export type ChecklistEnterOutcome =
  { kind: 'append'; itemId: string; result: OpResult } | { kind: 'end' }

/**
 * Return in an item's words (DSG-9703 rules 3 and 4): a non empty item makes the next item
 * directly after it, and return in an empty item ends the list and leaves the block as it was.
 */
export function checklistEnter(
  registry: BlockRegistry,
  blocks: BlockMap,
  input: { itemId: string; newItemId: string; now?: number },
): ChecklistEnterOutcome {
  const item = mustItem(blocks, input.itemId)
  if (toPlainText(item.text).trim() === '') return { kind: 'end' }
  const parentId = item.parentId
  if (parentId === null) return { kind: 'end' }
  if (!canAppendChecklistItem(blocks, parentId)) throw new ChecklistLimitError()
  const siblings = childrenOf(blocks, parentId)
  const index = siblings.findIndex((s) => s.id === item.id) + 1
  const result = insertBlock(registry, blocks, {
    id: input.newItemId,
    pageId: item.pageId,
    type: CHECKLIST_ITEM_TYPE,
    parentId,
    index,
    now: input.now,
  })
  return { kind: 'append', itemId: input.newItemId, result }
}

/**
 * Drag or arrow-key reorder (DSG-9703 rule 6): the item moves among its own checklist's items
 * and never out of the block. The index counts the items without the one being moved, so a drop
 * at the end of the list lands last.
 */
export function moveChecklistItem(
  registry: BlockRegistry,
  blocks: BlockMap,
  input: { itemId: string; toIndex: number; now?: number },
): OpResult {
  const item = mustItem(blocks, input.itemId)
  const parentId = item.parentId
  if (parentId === null) throw new BlockOpError('wrong-parent', 'an item sits inside a checklist')
  const rest = childrenOf(blocks, parentId).filter((sibling) => sibling.id !== item.id)
  const index = Math.max(0, Math.min(rest.length, Math.trunc(input.toIndex)))
  return moveBlock(registry, blocks, item.id, parentId, index, { now: input.now })
}
