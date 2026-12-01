/**
 * Responsive preview in the designer (DSG-906).
 *
 * The preview runs from 320 to 1920 pixels, snaps to breakpoint edges within four pixels, and shows
 * named device frames. It reads real data with the live queries and writes nothing: no layout, no
 * settings, no database. A public layout previews as a visitor sees it, with personal widgets
 * hidden.
 */

import { BREAKPOINTS, breakpointFor, type BreakpointName } from './breakpoints'

export const PREVIEW_MIN_WIDTH = 320
export const PREVIEW_MAX_WIDTH = 1920
/** A scrub within this distance of a breakpoint edge snaps to it (rule 1). */
export const SNAP_TOLERANCE_PX = 4

export const DEVICE_FRAMES = [
  { id: 'small-phone', width: 360 },
  { id: 'large-phone', width: 430 },
  { id: 'tablet', width: 834 },
  { id: 'laptop', width: 1280 },
  { id: 'desktop', width: 1600 },
] as const

export type DeviceFrameId = (typeof DEVICE_FRAMES)[number]['id']

/** Scrubber position: one pixel steps, snapped to a breakpoint edge when close enough. */
export function scrubWidth(width: number): number {
  const clamped = Math.min(PREVIEW_MAX_WIDTH, Math.max(PREVIEW_MIN_WIDTH, Math.round(width)))
  for (const edge of Object.values(BREAKPOINTS)) {
    if (edge < PREVIEW_MIN_WIDTH) continue
    if (Math.abs(clamped - edge) <= SNAP_TOLERANCE_PX) return edge
  }
  return clamped
}

/** Frames are presets and can be edited in local settings; unknown ids fall back to the width. */
export function frameWidth(id: string, overrides: Readonly<Record<string, number>> = {}): number {
  const override = overrides[id]
  if (typeof override === 'number') return scrubWidth(override)
  const frame = DEVICE_FRAMES.find((f) => f.id === id)
  return scrubWidth(frame ? frame.width : PREVIEW_MIN_WIDTH)
}

/** The label beside the scrubber: the breakpoint name and the reflow step (rule 6). */
export function previewLabel(width: number): { breakpoint: BreakpointName; reflowStep: number } {
  const name = breakpointFor(width)
  const order: BreakpointName[] = ['xs', 'sm', 'md', 'lg', 'xl']
  return { breakpoint: name, reflowStep: order.indexOf(name) }
}

/** Scale shown when the preview is wider than the editor area (rule 5). */
export function previewScale(
  width: number,
  editorWidth: number,
): { scale: number; scrolls: boolean } {
  if (width <= editorWidth) return { scale: 1, scrolls: false }
  return { scale: Number((editorWidth / width).toFixed(2)), scrolls: true }
}

export interface PreviewWidget {
  id: string
  personal: boolean
  /** Set when the widget failed to load; the preview shows its own error state (rule 3). */
  error?: string
}

export interface PreviewPlan {
  widgets: PreviewWidget[]
  /** Preview is read-only: this is always true, and the UI shows no editing affordances (rule 4). */
  readOnly: true
  /** Always false: a preview never issues a write (rule 4). */
  writes: false
}

/** A public layout previews as a visitor: personal widgets are hidden (rule 7). */
export function previewPlan(
  widgets: readonly PreviewWidget[],
  options: { publicLayout?: boolean } = {},
): PreviewPlan {
  const visible = options.publicLayout ? widgets.filter((w) => !w.personal) : [...widgets]
  return { widgets: visible, readOnly: true, writes: false }
}
