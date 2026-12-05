import { toPlainText, textToRuns, type Block } from '@learning-hub/core/blocks/index'
import { inheritsDirection } from '@learning-hub/core/editor/direction'
import { isBlockLocked } from '@learning-hub/core/blocks/locked'
import type { BlockOp } from '@/lib/blocks-api'

/**
 * The keyboard rules of the block surface, kept pure so they can be tested without a DOM.
 *
 * `intentFor` turns a key press plus the caret's surroundings into one intent; `opsForIntent` turns
 * an intent into the operations the route accepts. Text edits send a single run, so a block whose
 * text carries marks loses them when its text is edited here; blocks that are not edited are never
 * written.
 */

export type Intent =
  | { kind: 'split'; offset: number }
  | { kind: 'merge-back' }
  | { kind: 'indent' }
  | { kind: 'outdent' }
  | { kind: 'focus-prev' }
  | { kind: 'focus-next' }
  | { kind: 'convert'; type: string }
  | { kind: 'delete' }
  | null

export interface KeyLike {
  key: string
  shiftKey?: boolean
  metaKey?: boolean
  ctrlKey?: boolean
  altKey?: boolean
}

export interface CaretContext {
  /** Caret offset inside the block's plain text. */
  offset: number
  textLength: number
  /** True when the block has a previous sibling that can absorb a merge. */
  hasPrevious: boolean
  /** True when the block has a previous sibling it can be nested under. */
  canIndent: boolean
  /** True when the block sits inside a parent. */
  canOutdent: boolean
}

/** The block types the surface offers today; the model accepts more. */
export const SURFACE_TYPES = ['paragraph', 'heading', 'bulleted_list_item', 'to_do'] as const
export type SurfaceType = (typeof SURFACE_TYPES)[number]

/** Live blocks of a page in tree order (deleted tombstones dropped, siblings by position). */
export function liveBlocks(blocks: readonly Block[]): Block[] {
  const live = blocks.filter((b) => b.deletedAt === null || b.deletedAt === undefined)
  const byParent = new Map<string | null, Block[]>()
  for (const block of live) {
    const list = byParent.get(block.parentId ?? null) ?? []
    list.push(block)
    byParent.set(block.parentId ?? null, list)
  }
  for (const list of byParent.values()) list.sort((a, b) => (a.position < b.position ? -1 : 1))
  const out: Block[] = []
  const walk = (parentId: string | null) => {
    for (const block of byParent.get(parentId) ?? []) {
      out.push(block)
      walk(block.id)
    }
  }
  walk(null)
  return out
}

/** Sibling index of a block among its live siblings. */
export function siblingIndex(blocks: readonly Block[], id: string): number {
  const block = blocks.find((b) => b.id === id)
  if (!block) return -1
  return blocks
    .filter((b) => (b.parentId ?? null) === (block.parentId ?? null))
    .sort((a, b) => (a.position < b.position ? -1 : 1))
    .findIndex((b) => b.id === id)
}

/** Previous sibling of a block, or null when it is the first child. */
export function previousSibling(blocks: readonly Block[], id: string): Block | null {
  const block = blocks.find((b) => b.id === id)
  if (!block) return null
  const siblings = blocks
    .filter((b) => (b.parentId ?? null) === (block.parentId ?? null))
    .sort((a, b) => (a.position < b.position ? -1 : 1))
  const at = siblings.findIndex((b) => b.id === id)
  return at > 0 ? siblings[at - 1]! : null
}

/** One key press to one intent. Anything the surface does not own is `null`. */
export function intentFor(key: KeyLike, caret: CaretContext): Intent {
  const mod = key.metaKey === true || key.ctrlKey === true
  if (mod && !key.shiftKey) {
    if (key.key === '1') return { kind: 'convert', type: 'heading' }
    if (key.key === '2') return { kind: 'convert', type: 'paragraph' }
    if (key.key === '3') return { kind: 'convert', type: 'to_do' }
    if (key.key === '4') return { kind: 'convert', type: 'bulleted_list_item' }
    if (key.key === 'Enter') return { kind: 'split', offset: caret.offset }
    return null
  }
  if (key.altKey) return null
  if (key.key === 'Enter') return { kind: 'split', offset: caret.offset }
  if (key.key === 'Backspace' && caret.offset === 0) {
    if (caret.textLength === 0) return { kind: 'delete' }
    return caret.hasPrevious ? { kind: 'merge-back' } : null
  }
  if (key.key === 'Tab') {
    if (key.shiftKey) return caret.canOutdent ? { kind: 'outdent' } : null
    return caret.canIndent ? { kind: 'indent' } : null
  }
  if (key.key === 'ArrowUp') return { kind: 'focus-prev' }
  if (key.key === 'ArrowDown') return { kind: 'focus-next' }
  return null
}

/** The operations an intent becomes, given the tree and the block the caret is in. */
export function opsForIntent(
  intent: Intent,
  blocks: readonly Block[],
  id: string,
): { ops: BlockOp[]; focus: string | null } {
  const live = liveBlocks(blocks)
  const block = live.find((b) => b.id === id)
  if (!intent || !block) return { ops: [], focus: null }
  const text = toPlainText(block.text ?? [])
  const parentId = block.parentId ?? null
  const at = siblingIndex(live, id)

  switch (intent.kind) {
    case 'split': {
      const left = text.slice(0, intent.offset)
      const right = text.slice(intent.offset)
      return {
        ops: [
          { kind: 'update', id, text: textToRuns(left) },
          {
            kind: 'insert',
            parentId,
            index: at + 1,
            type: block.type,
            text: textToRuns(right),
            // A new block copies the direction of the one before it (COL-1210).
            ...(block.dir && block.dir !== 'auto' ? { dir: inheritsDirection(block.dir) } : {}),
          },
        ],
        focus: null,
      }
    }
    case 'merge-back': {
      const previous = previousSibling(live, id)
      if (!previous) return { ops: [], focus: null }
      return {
        ops: [
          {
            kind: 'update',
            id: previous.id,
            text: textToRuns(toPlainText(previous.text ?? []) + text),
          },
          { kind: 'delete', id },
        ],
        focus: previous.id,
      }
    }
    case 'indent': {
      const previous = previousSibling(live, id)
      if (!previous) return { ops: [], focus: null }
      const children = live.filter((b) => (b.parentId ?? null) === previous.id)
      return {
        ops: [{ kind: 'move', id, parentId: previous.id, index: children.length }],
        focus: id,
      }
    }
    case 'outdent': {
      if (parentId === null) return { ops: [], focus: null }
      const parent = live.find((b) => b.id === parentId)
      if (!parent) return { ops: [], focus: null }
      const grandparent = parent.parentId ?? null
      return {
        ops: [
          { kind: 'move', id, parentId: grandparent, index: siblingIndex(live, parent.id) + 1 },
        ],
        focus: id,
      }
    }
    case 'convert': {
      // Headings hold no children, so converting a parent would orphan its subtree.
      const hasChildren = live.some((b) => (b.parentId ?? null) === id)
      if (intent.type === 'heading' && hasChildren) return { ops: [], focus: id }
      return { ops: [{ kind: 'convert', id, type: intent.type }], focus: id }
    }
    case 'delete':
      return { ops: [{ kind: 'delete', id }], focus: null }
    case 'focus-prev':
    case 'focus-next': {
      const next = live[intent.kind === 'focus-prev' ? at - 1 : at + 1]
      return { ops: [], focus: next?.id ?? null }
    }
  }
}

/**
 * A row's props after the person hides it, or puts it back (DSG-14101). Everything else the block
 * carries rides along: hiding a to-do must not clear its tick, and showing it again must not lose
 * anything a later version stored there.
 */
export function hiddenProps(props: unknown, hidden: boolean): Record<string, unknown> {
  const next: Record<string, unknown> = { ...((props as Record<string, unknown>) ?? {}) }
  if (hidden) next.hidden = true
  else delete next.hidden
  return next
}

/**
 * What a row offers (DSG-15000). A locked block takes no edit from this surface at all, so its row
 * is read-only and shows no menu; the server refuses the patch otherwise and the row would look
 * editable right up until it failed.
 */
export function rowIsEditable(block: Block): boolean {
  return !isBlockLocked(block)
}
