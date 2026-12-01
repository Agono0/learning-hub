/**
 * @file layout.ts
 * @description Print layout rules: what never prints, page breaks, theme, scaling, paper and page
 * ranges (spec 25, PLAT-250 rules 2-4, PLAT-253, PLAT-637, PLAT-640, PLAT-899, PLAT-902, PLAT-904).
 *
 * Pure, no I/O. The web layer turns these into stylesheet and pagination decisions.
 */

/**
 * UI chrome regions that never print (PLAT-250 rule 2). The print stylesheet hides exactly this
 * list; adding a printable view means auditing it against the list (PLAT-899 rule 1).
 */
export const PRINT_HIDDEN_REGIONS = [
  'navigation',
  'buttons',
  'sync-indicators',
  'sidebars',
  'toasts',
  'avatars-interactive',
] as const
export type PrintHiddenRegion = (typeof PRINT_HIDDEN_REGIONS)[number]

export function printsInOutput(region: string): boolean {
  return !(PRINT_HIDDEN_REGIONS as readonly string[]).includes(region)
}

/**
 * Page-break policy for long lists (PLAT-250 rule 3, PLAT-899 rule 3): item cards never split,
 * list headers repeat per page, headings never orphan, table rows never split mid-cell.
 */
export interface PageBreakPolicy {
  avoidInsideCard: boolean
  repeatListHeaders: boolean
  keepHeadingWithNext: boolean
  avoidInsideTableRow: boolean
}

export function pageBreakPolicy(): PageBreakPolicy {
  return {
    avoidInsideCard: true,
    repeatListHeaders: true,
    keepHeadingWithNext: true,
    avoidInsideTableRow: true,
  }
}

/**
 * Print is always light-background; dark mode never leaks into print output (PLAT-253 rule 4,
 * PLAT-899 rule 4).
 */
export function printTheme(): 'light' {
  return 'light'
}

/**
 * What an empty printable view emits: a named empty state, never a blank page (PLAT-253 rule 1).
 * The caller supplies the localized empty-state name.
 */
export type PrintBody = { kind: 'empty-state' } | { kind: 'content'; pageCount: number }

export function planPrintBody(itemCount: number): PrintBody {
  return itemCount <= 0 ? { kind: 'empty-state' } : { kind: 'content', pageCount: itemCount }
}

/** A failed embedded image prints as a placeholder box with its alt text (PLAT-253 rule 3). */
export function failedImageOutput(altText: string): { kind: 'placeholder'; altText: string } {
  return { kind: 'placeholder', altText }
}

/**
 * Default paper size follows locale: Letter where Letter is standard, A4 elsewhere (PLAT-637
 * rule 3). The printer's reported size and hard margins always win over this default (PLAT-637
 * rule 4, PLAT-902 rule 2).
 */
export type PaperSize = 'letter' | 'a4'

const LETTER_REGIONS = new Set(['US', 'CA', 'MX', 'PH', 'CO', 'CL', 'VE'])

export function defaultPaperSize(locale: string | null | undefined): PaperSize {
  const region = locale?.split(/[-_]/)[1]?.toUpperCase()
  return region && LETTER_REGIONS.has(region) ? 'letter' : 'a4'
}

/**
 * Scaling at default settings fits content to the selected paper; overflow never silently clips
 * (PLAT-637 rule 1). Wide content shrink-to-fits down to the floor, then paginates instead of
 * shrinking further (PLAT-637 rule 2).
 */
export const MIN_SCALE_FLOOR = 0.5

export type ScaleDecision =
  { action: 'fit' } | { action: 'shrink'; scale: number } | { action: 'paginate' }

export function planScaling(contentWidth: number, printableWidth: number): ScaleDecision {
  if (
    !Number.isFinite(contentWidth) ||
    !Number.isFinite(printableWidth) ||
    contentWidth <= 0 ||
    printableWidth <= 0
  ) {
    return { action: 'fit' }
  }
  if (contentWidth <= printableWidth) return { action: 'fit' }
  const scale = printableWidth / contentWidth
  if (scale >= MIN_SCALE_FLOOR) return { action: 'shrink', scale }
  return { action: 'paginate' }
}

/**
 * Validate a requested page range against the document before printing; invalid ranges disable
 * print (PLAT-640 rule 2). Accepts 1-based inclusive ranges.
 */
export function validatePageRange(from: number, to: number, pageCount: number): { valid: boolean } {
  const ok =
    Number.isInteger(from) &&
    Number.isInteger(to) &&
    Number.isInteger(pageCount) &&
    pageCount > 0 &&
    from >= 1 &&
    to >= from &&
    to <= pageCount
  return { valid: ok }
}

/**
 * What a selection print carries: exactly the selection, never hidden context (PLAT-640 rule 1,
 * PLAT-904 rule 1). Collapsed sections print collapsed unless the user expands them (PLAT-904
 * rule 2); attachments print as references unless embedding was chosen (PLAT-904 rule 3).
 */
export interface PrintSelectionPlan {
  includeSelectionOnly: true
  expandCollapsed: boolean
  embedAttachments: boolean
}

export function planSelectionPrint(options: {
  expandCollapsed?: boolean
  embedAttachments?: boolean
}): PrintSelectionPlan {
  return {
    includeSelectionOnly: true,
    expandCollapsed: options.expandCollapsed === true,
    embedAttachments: options.embedAttachments === true,
  }
}
