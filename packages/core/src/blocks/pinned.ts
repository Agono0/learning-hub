/**
 * A block pinned to the top of a page (DSG-16300..16301).
 *
 * A pinned block keeps its place in the page's order and stays in view while the rest scrolls. The
 * page draws it once, in the pinned strip, and never a second time where it sits. A page pins one
 * block at most, and a second pin takes the place of the first without a message. A hidden block
 * is never pinned. The flag rides in block props, so no column changes.
 */
import { isBlockHidden } from './hidden'
import type { Block } from './tree'

export const PINNED_PIN_KEY = 'designer.pinned.pin'

export const PINNED_UNPIN_KEY = 'designer.pinned.unpin'

export const PINNED_HELP_KEY = 'designer.pinned.help'

/** DSG-16300.6: a hidden block never counts as pinned, whatever its flag says. */
export function isBlockPinned(block: Block): boolean {
  return block.props.pinned === true && !isBlockHidden(block)
}

/** The one pinned block of a page, or null. The first one in page order wins if data holds two. */
export function pinnedBlock(blocks: readonly Block[]): Block | null {
  return blocks.find(isBlockPinned) ?? null
}

/** Whether the pin control is offered for this block: never for a hidden one. */
export function canPin(block: Block): boolean {
  return !isBlockHidden(block)
}

/**
 * DSG-16300.4: pin one block. Every other block loses its pin, so the page never holds two.
 * Order and every other field stay as they were (DSG-16300.2). A hidden block is returned as is.
 */
export function pinBlock(blocks: readonly Block[], blockId: string): Block[] {
  const target = blocks.find((block) => block.id === blockId)
  if (!target || !canPin(target)) return [...blocks]
  return blocks.map((block) => {
    if (block.id === blockId) return { ...block, props: { ...block.props, pinned: true } }
    if (block.props.pinned === true) return unpinOne(block)
    return block
  })
}

function unpinOne(block: Block): Block {
  const props = { ...block.props }
  delete props.pinned
  return { ...block, props }
}

/** Remove the pin from one block. */
export function unpinBlock(blocks: readonly Block[], blockId: string): Block[] {
  return blocks.map((block) => (block.id === blockId ? unpinOne(block) : block))
}

/**
 * DSG-16300.3: the blocks the page body draws in order. The pinned block is left out here because
 * the pinned strip draws it, so it shows once. Hidden blocks take no room (DSG-14100).
 */
export function bodyBlocks(blocks: readonly Block[]): Block[] {
  const pinned = pinnedBlock(blocks)
  return blocks.filter((block) => !isBlockHidden(block) && block !== pinned)
}

/** DSG-16301.1: the strip takes at most this share of a narrow screen's height, in vh. */
export const PINNED_MAX_VH_NARROW = 25
