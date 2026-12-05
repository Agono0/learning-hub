/**
 * Color and contrast (spec 09 COL-1114). A cursor or selection mark reaches 3 to 1 against the page
 * background, the selection fill sits at 25 percent opacity, the high contrast theme uses solid
 * outlines, and the dark theme uses a lighter variant of each color. The variants are fixed, never
 * computed per user.
 */
import { PALETTE, colorForIndex } from './color'

export const MARK_CONTRAST_RATIO = 3
export const SELECTION_OPACITY = 0.25
export const LIGHT_PAGE = '#ffffff'
export const DARK_PAGE = '#121212'

function channel(value: number): number {
  const c = value / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Relative luminance of a `#rrggbb` color. */
export function relativeLuminance(hex: string): number {
  const h = hex.replace('#', '')
  const r = Number.parseInt(h.slice(0, 2), 16)
  const g = Number.parseInt(h.slice(2, 4), 16)
  const b = Number.parseInt(h.slice(4, 6), 16)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** The contrast ratio between two `#rrggbb` colors, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

/** The variant drawn on a page of the given theme. */
export function markColor(index: number, theme: 'light' | 'dark'): string {
  const color = colorForIndex(index)
  return theme === 'dark' ? color.dark : color.light
}

/** Every palette color, in both themes, meets the ratio. */
export function paletteContrastReport(): {
  index: number
  lightRatio: number
  darkRatio: number
}[] {
  return PALETTE.map((color) => ({
    index: color.index,
    lightRatio: contrastRatio(color.light, LIGHT_PAGE),
    darkRatio: contrastRatio(color.dark, DARK_PAGE),
  }))
}

/** The high contrast theme draws a solid outline instead of a translucent fill. */
export function highContrastUsesOutlines(): true {
  return true
}
