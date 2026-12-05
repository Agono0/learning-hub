/**
 * Ink regions (spec area 55, ZNE-001 to ZNE-008). A region is a rectangle in
 * page fractions, never in pixels: the same region has to mean the same place
 * on a 1000 by 1400 page and on a 500 by 700 one.
 */
import { normalizeArabic } from '../i18n/arabic-text'

export type RegionKind = 'text' | 'diagram' | 'math' | 'figure' | 'margin'

export const REGION_KINDS: RegionKind[] = ['text', 'diagram', 'math', 'figure', 'margin']

export interface RegionRect {
  /** Fractions of the page, 0 to 1. */
  x: number
  y: number
  w: number
  h: number
}

export interface Region {
  id: string
  page: number
  label: string
  kind: RegionKind
  rect: RegionRect
  /** Recognised text, used by search (ZNE-003). */
  text: string
  /** Note ids this region is linked to (ZNE-005). */
  noteIds: string[]
}

export interface PageSize {
  width: number
  height: number
}

/** The fold search and sorting use, so an Arabic label matches without its marks. */
export function regionKey(text: string): string {
  return normalizeArabic(text, {
    stripMarks: true,
    foldAlef: true,
    foldYa: true,
    foldTaMarbuta: true,
  })
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}
