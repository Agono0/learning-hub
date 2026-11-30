/** Print sheet model (DSG-9500..9504): what a page puts on paper. No DOM, no network. */
import { compareSiblings } from '../blocks/order'
import { toPlainText } from '../blocks/text'
import type { Block } from '../blocks/tree'
import { blockAppearance, type BlockSurface } from '../design-tokens/block-appearance'

/** A block up to this many printed lines stays on one sheet (DSG-9501.1). */
export const PRINT_SHORT_LINES = 12
/** Characters one printed line holds at the sheet's column width and type size. */
export const PRINT_LINE_CHARS = 78

export interface PrintSheetBlock {
  block: Block
  surface: BlockSurface
  lines: number
  /** True when the block must not be split across two sheets. */
  short: boolean
  children: PrintSheetBlock[]
}

/** Lines a block's words take on the sheet. An empty block still holds one line. */
export function printLineCount(text: string): number {
  return text
    .split('\n')
    .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / PRINT_LINE_CHARS)), 0)
}

/** A hidden or deleted block never reaches paper (DSG-9500.7). */
export function printedBlock(block: Block): boolean {
  return block.deletedAt === null && block.props.hidden !== true
}

/** The page as the sheet draws it: visible blocks in their own order, children under their parent. */
export function printSheetBlocks(blocks: readonly Block[]): PrintSheetBlock[] {
  const live = blocks.filter(printedBlock)
  const draw = (parentId: string | null): PrintSheetBlock[] =>
    live
      .filter((block) => block.parentId === parentId)
      .sort(compareSiblings)
      .map((block) => {
        const lines = printLineCount(toPlainText(block.text))
        return {
          block,
          surface: blockAppearance(block.props).surface,
          lines,
          short: lines <= PRINT_SHORT_LINES,
          children: draw(block.id),
        }
      })
  return draw(null)
}
