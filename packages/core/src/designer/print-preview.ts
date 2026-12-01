/**
 * AS-BUILT (MKT-606): print preview fidelity.
 *
 * Owner modules reused, not forked: design-tokens/print.ts owns page geometry,
 * margins and the print tokens the preview shows; designer/print-layout.ts owns
 * widget-level pagination for on-screen print plans. This file is the document
 * preview model that sits on the same page geometry the export uses, so preview
 * and export cannot drift.
 */
import {
  pageGeometry,
  type PageMargin,
  type PageOrientation,
  type PageSize,
} from '../design-tokens/print'

export type PrintBlockKind = 'heading' | 'paragraph' | 'table-row' | 'code' | 'image' | 'table'

export interface PrintBlock {
  id: string
  kind: PrintBlockKind
  heightMm: number
  /** Rule 2: a heading keeps its first paragraph on the same page. */
  keepWithNext?: boolean
  /** Explicit author break, honoured as-is. */
  pageBreakBefore?: boolean
}

export interface PreviewOptions {
  pageSize: PageSize
  margin: PageMargin
  orientation?: PageOrientation
}

export interface PreviewPage {
  index: number
  blocks: string[]
  breakMarkerBefore?: string
}

export interface PreviewPlan {
  pages: PreviewPage[]
  /** Page indices where a break marker is shown. */
  breakMarkers: number[]
  /** Rule 3: what the preview cannot show. */
  limitations: string[]
  /** Rule 5: set when the document is long enough that only the first 10 pages render. */
  previewLimitNotice: string | null
  previewedPages: number
  totalPages: number
  /** Rule 6: re-render budget for documents under 10 pages. */
  rerenderBudgetMs: number
  /** Blocks that could not fit any page whole and were placed alone. */
  oversizedBlocks: string[]
}

/** Rule 3: stated in the preview, never implied. */
export const PREVIEW_LIMITATIONS = [
  'printer margins',
  'paper tint',
  'printer colour profile',
] as const

export const PREVIEW_PAGE_CAP = 10
export const PREVIEW_CAP_THRESHOLD = 40
export const PREVIEW_RERENDER_BUDGET_MS = 500
export const PREVIEW_RERENDER_PAGE_LIMIT = 10

/** Rule 2: table rows and code blocks are atomic; headings bind to what follows. */
function isAtomic(block: PrintBlock): boolean {
  return block.kind === 'table-row' || block.kind === 'code' || block.kind === 'table'
}

interface Unit {
  blocks: PrintBlock[]
  heightMm: number
  breakBefore: boolean
}

/** Group blocks into units that must stay on one page. */
export function groupUnits(blocks: PrintBlock[]): Unit[] {
  const units: Unit[] = []
  let i = 0
  while (i < blocks.length) {
    const block = blocks[i]
    const group = [block]
    if (block.keepWithNext && i + 1 < blocks.length && !isAtomic(block)) {
      group.push(blocks[i + 1])
      i += 1
    }
    units.push({
      blocks: group,
      heightMm: group.reduce((sum, b) => sum + b.heightMm, 0),
      breakBefore: block.pageBreakBefore === true,
    })
    i += 1
  }
  return units
}

/**
 * Rules 1, 2 and 5: page the document on the real content height, never splitting
 * an atomic block or orphaning a heading, and cap the preview at ten pages for long
 * documents.
 */
export function previewPlan(blocks: PrintBlock[], options: PreviewOptions): PreviewPlan {
  const geometry = pageGeometry(options)
  const contentHeight = geometry.contentHeightMm
  const units = groupUnits(blocks)
  const pages: PreviewPage[] = []
  const oversizedBlocks: string[] = []
  let current: PrintPage = { index: 1, blocks: [], height: 0 }

  const flush = () => {
    if (current.blocks.length > 0 || pages.length === 0) {
      pages.push({ index: current.index, blocks: current.blocks })
    }
  }

  for (const unit of units) {
    const overflows = current.height + unit.heightMm > contentHeight && current.blocks.length > 0
    if (unit.breakBefore || overflows) {
      flush()
      current = { index: current.index + 1, blocks: [], height: 0 }
    }
    if (unit.heightMm > contentHeight) {
      oversizedBlocks.push(unit.blocks[0].id)
    }
    current.blocks.push(...unit.blocks.map((b) => b.id))
    current.height += unit.heightMm
  }
  flush()

  const totalPages = pages.length
  const previewedPages = totalPages > PREVIEW_CAP_THRESHOLD ? PREVIEW_PAGE_CAP : totalPages
  const shown = pages.slice(0, previewedPages)

  return {
    pages: shown,
    breakMarkers: shown.slice(1).map((page) => page.index),
    limitations: [...PREVIEW_LIMITATIONS],
    previewLimitNotice:
      totalPages > PREVIEW_CAP_THRESHOLD
        ? `Showing the first ${PREVIEW_PAGE_CAP} of ${totalPages} pages. Jump to any page number to preview it.`
        : null,
    previewedPages,
    totalPages,
    rerenderBudgetMs: totalPages < PREVIEW_RERENDER_PAGE_LIMIT ? PREVIEW_RERENDER_BUDGET_MS : 0,
    oversizedBlocks,
  }
}

/** Rule 7: one keyboard stop per page, announced with its number. */
export interface PreviewA11yNode {
  page: number
  label: string
  tabIndex: 0
}

export function previewA11yNodes(plan: PreviewPlan): PreviewA11yNode[] {
  return plan.pages.map((page) => ({
    page: page.index,
    label: `Page ${page.index} of ${plan.totalPages}`,
    tabIndex: 0,
  }))
}

interface PrintPage {
  index: number
  blocks: string[]
  height: number
}
