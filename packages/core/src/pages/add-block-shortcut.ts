/**
 * A shortcut that adds a block (DSG-15300..15304).
 *
 * The shortcut puts a plain text block under the block the person is on, with the cursor in it, so
 * they type at once. It never adds the block at the end of the page when a block is under the
 * cursor, never reuses the last kind, never adds two blocks for one press, and does nothing at all
 * on a page the person cannot edit. A press inside a block's own text adds nothing and leaves the
 * text alone, except at the very start of a block where the new block goes above it. A press while
 * a letter is being composed, inside a code block or inside a table cell does nothing either.
 */
import { DEFAULT_SHORTCUTS } from '../tasks/shortcuts'

export const ADD_BLOCK_BINDING = 'designer.add-block'

export const ADD_BLOCK_KIND = 'paragraph'

export const ADD_BLOCK_HELP_KEY = 'designer.addBlock.help'

/** Where the person's cursor is when the shortcut is pressed. */
export type ShortcutFocus = 'page' | 'text' | 'code' | 'cell'

export interface AddBlockInput {
  /** The page takes edits at all (a locked page or a reader's page does not). */
  editable: boolean
  /** How many blocks the page holds. */
  blockCount: number
  /** The block the person is on, or null when they are on none. */
  currentId: string | null
  /** The block's place among the page's blocks. */
  currentIndex: number
  focus: ShortcutFocus
  /** Inside a block's text, the cursor sits at the very start of that block. */
  caretAtStart?: boolean
  /** The person is composing a letter with their own input method. */
  composing?: boolean
}

export interface AddBlockTarget {
  /** The kind the new block takes: a plain text block, never the last kind. */
  kind: typeof ADD_BLOCK_KIND
  /** Where the new block goes among the page's blocks. */
  index: number
  place: 'above' | 'below' | 'first'
  /** The cursor moves into the new block so the person types at once. */
  focusNew: true
}

/**
 * DSG-15300 to DSG-15303: where a press puts the new block, or null when the press does nothing.
 * One press is one block: the caller adds exactly what comes back.
 */
export function addBlockTarget(input: AddBlockInput): AddBlockTarget | null {
  if (!input.editable) return null
  if (input.composing === true) return null
  if (input.focus === 'code' || input.focus === 'cell') return null
  if (input.focus === 'text' && input.caretAtStart !== true) return null

  if (input.blockCount === 0) {
    return { kind: ADD_BLOCK_KIND, index: 0, place: 'first', focusNew: true }
  }
  if (input.currentId === null) {
    return { kind: ADD_BLOCK_KIND, index: input.blockCount, place: 'below', focusNew: true }
  }
  if (input.focus === 'text' && input.caretAtStart === true) {
    return {
      kind: ADD_BLOCK_KIND,
      index: Math.max(0, input.currentIndex),
      place: 'above',
      focusNew: true,
    }
  }
  return {
    kind: ADD_BLOCK_KIND,
    index: Math.min(input.blockCount, input.currentIndex + 1),
    place: 'below',
    focusNew: true,
  }
}

/** The combo the shortcut answers to, with the person's own override applied. */
export function addBlockCombo(effective: Record<string, string>): string {
  const binding = DEFAULT_SHORTCUTS.find((item) => item.id === ADD_BLOCK_BINDING)
  return effective[ADD_BLOCK_BINDING] ?? binding?.defaultCombo ?? ''
}
