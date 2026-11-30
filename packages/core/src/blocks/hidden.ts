/**
 * A block the person hides from a page (DSG-14100..14101).
 *
 * A hidden block stays on the page and keeps its place in the order, its kind, its text and its
 * appearance, and it takes no room: the block after it moves up and nothing marks the gap. The app
 * never hides a block by itself and never hides one for being empty. A page with hidden blocks
 * offers one control that says how many there are and opens a short list with the first line of
 * each, and a block brought back stands where it stood rather than at the end.
 */
import { toPlainText } from './text'
import type { Block } from './tree'

export const HIDDEN_SHOW_KEY = 'designer.hidden.show'

export const HIDDEN_HIDE_KEY = 'designer.hidden.hide'

export const HIDDEN_UNHIDE_KEY = 'designer.hidden.unhide'

export const HIDDEN_HELP_KEY = 'designer.hidden.help'

/** True when the person hid this block. Only an explicit flag counts; nothing else hides a block. */
export function isBlockHidden(block: Block): boolean {
  return block.props.hidden === true
}

/** DSG-14100: hiding keeps the block as it is and only marks it. */
export function hideBlock(block: Block): Block {
  return { ...block, props: { ...block.props, hidden: true } }
}

/** DSG-14101.3: a block comes back where it stood, with its own text and kind. */
export function showBlock(block: Block): Block {
  const props = { ...block.props }
  delete props.hidden
  return { ...block, props }
}

/** DSG-14100.2: the blocks the page draws, in their own order, with no room left for a hidden one. */
export function visibleBlocks(blocks: readonly Block[]): Block[] {
  return blocks.filter((block) => !isBlockHidden(block))
}

/** The first line of a block's own text, for the short list of hidden blocks. */
export function hiddenFirstLine(block: Block): string {
  const text = toPlainText(block.text).split('\n')[0].trim()
  return text
}

export interface HiddenItem {
  id: string
  /** Only the first line, never the whole text (DSG-14101.4). */
  firstLine: string
}

export interface HiddenList {
  /** How many blocks are hidden. Nothing else on the page counts them (DSG-14101.5). */
  count: number
  items: HiddenItem[]
  /** The one control's own name. */
  controlKey: string
}

/**
 * DSG-14101: the control a page offers when it has hidden blocks. A page with none gets nothing at
 * all, so no control stands for zero hidden blocks.
 */
export function hiddenList(blocks: readonly Block[]): HiddenList | null {
  const hidden = blocks.filter(isBlockHidden)
  if (hidden.length === 0) return null
  return {
    count: hidden.length,
    items: hidden.map((block) => ({ id: block.id, firstLine: hiddenFirstLine(block) })),
    controlKey: HIDDEN_SHOW_KEY,
  }
}

/** Where a block stands among its siblings, so a restored block returns to that place. */
export function blockPlace(blocks: readonly Block[], blockId: string): number {
  return blocks.findIndex((block) => block.id === blockId)
}

/** The order of a page's blocks, hidden ones included, which a hide never changes. */
export function pageOrder(blocks: readonly Block[]): string[] {
  return blocks.map((block) => block.id)
}
