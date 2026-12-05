/**
 * One named breakpoint set for pages, layouts and the designer (DSG-900).
 *
 * Five names, in CSS pixels, exported from here and nowhere else: a widget must not behave
 * differently on two screens of the same width. Column based widgets respond to their column width
 * through container queries; only full screen surfaces use the viewport. Print always uses `lg`, and
 * zoom above 150 percent is treated as one step narrower so a zoomed page never overflows.
 */

export const BREAKPOINT_NAMES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
export type BreakpointName = (typeof BREAKPOINT_NAMES)[number]

/** Minimum width for each name, in CSS pixels. `xs` starts at zero. */
export const BREAKPOINTS: Record<BreakpointName, number> = {
  xs: 0,
  sm: 480,
  md: 768,
  lg: 1100,
  xl: 1440,
}

/** Print never uses the narrowest layout (rule 5). */
export const PRINT_BREAKPOINT: BreakpointName = 'lg'
/** Above this zoom the surface is treated as one step narrower (rule 6). */
export const ZOOM_NARROWING_THRESHOLD = 1.5

/** The breakpoint a width falls in. Below the first minimum is still `xs`. */
export function breakpointFor(width: number): BreakpointName {
  let name: BreakpointName = 'xs'
  for (const candidate of BREAKPOINT_NAMES) {
    if (width >= BREAKPOINTS[candidate]) name = candidate
  }
  return name
}

/** How a surface is measured: a page body is a container, a full screen surface is the viewport. */
export function queryKind(surface: 'page-body' | 'full-screen'): 'container' | 'viewport' {
  return surface === 'page-body' ? 'container' : 'viewport'
}

/** What a widget responds to: its own column width inside a layout, never the window (rule 3). */
export function responsiveWidth(input: {
  surface: 'page-body' | 'full-screen'
  columnWidthPx: number
  viewportWidthPx: number
}): number {
  return queryKind(input.surface) === 'container' ? input.columnWidthPx : input.viewportWidthPx
}

/**
 * Effective width for a zoom level: above 150 percent the surface steps one name narrower, which
 * means it uses the previous breakpoint's upper bound as its width.
 */
export function zoomAdjustedWidth(width: number, zoom: number): number {
  if (zoom <= ZOOM_NARROWING_THRESHOLD) return width
  const index = BREAKPOINT_NAMES.indexOf(breakpointFor(width))
  if (index <= 0) return width
  return BREAKPOINTS[BREAKPOINT_NAMES[index - 1]]
}

/** The breakpoint a print job uses, whatever the screen width (rule 5). */
export function printBreakpoint(): BreakpointName {
  return PRINT_BREAKPOINT
}
