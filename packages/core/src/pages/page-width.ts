/**
 * A page at a chosen width (DSG-13500..13501).
 *
 * The width is kept with the page and applies to that page only. It runs from 480 to 1200 and the
 * control offers three steps and a number. The page lays out at the chosen width up to the window's
 * own width, so a narrow window never gets a sideways scroll. A block keeps its own size: a block
 * wider than the page is cut at the page edge and never scaled, and a narrower block is never
 * stretched. Nothing here changes block order or text.
 */
export const PAGE_WIDTH_MIN = 480

export const PAGE_WIDTH_MAX = 1200

export const PAGE_WIDTH_DEFAULT = 800

export const PAGE_WIDTH_LABEL_KEY = 'designer.pageWidth.label'

export const PAGE_WIDTH_HELP_KEY = 'designer.pageWidth.help'

export const PAGE_WIDTH_STEPS = [
  { id: 'narrow', width: 560, key: 'designer.pageWidth.narrow' },
  { id: 'medium', width: 800, key: 'designer.pageWidth.medium' },
  { id: 'wide', width: 1100, key: 'designer.pageWidth.wide' },
] as const

/** DSG-13500: a width is a whole number inside the range. Anything else falls back to the default. */
export function normalizePageWidth(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return PAGE_WIDTH_DEFAULT
  return Math.min(PAGE_WIDTH_MAX, Math.max(PAGE_WIDTH_MIN, Math.round(value)))
}

/** DSG-13501.1..2: the page is as wide as chosen, never wider than the window. */
export function layoutWidth(chosen: unknown, windowWidth: number): number {
  const width = normalizePageWidth(chosen)
  if (!Number.isFinite(windowWidth) || windowWidth <= 0) return width
  return Math.min(width, Math.floor(windowWidth))
}

/** The step the control marks, or null when the width is a custom number between steps. */
export function activeStep(chosen: unknown): (typeof PAGE_WIDTH_STEPS)[number]['id'] | null {
  const width = normalizePageWidth(chosen)
  return PAGE_WIDTH_STEPS.find((step) => step.width === width)?.id ?? null
}

/**
 * DSG-13500.3 and 13501.4: the style a block's own box gets. A wide block is cut at the page edge
 * by the page's overflow, never scaled, and a narrow one keeps its width.
 */
export const PAGE_BLOCK_BOX = { maxWidth: 'none', transform: 'none' } as const
