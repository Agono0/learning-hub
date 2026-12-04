/**
 * Region kinds as the reader sees them (ZNE-001 rule 2, ZNE-002 rules 1, 2 and 5).
 *
 * A kind is never shown by colour alone: each one has a colour, a pattern and an icon name, so a reader who
 * cannot tell two colours apart still tells the regions apart. The label key names the kind in words, so the
 * icon is never the only cue either. What a kind does besides look different is listed in `KIND_BEHAVIOUR`.
 */
import type { RegionKind } from './types'

export type RegionPattern = 'solid' | 'dashed' | 'dotted' | 'double' | 'dash-dot'

export interface RegionStyle {
  /** A CSS colour that holds contrast on a light and on a dark page. */
  color: string
  pattern: RegionPattern
  /** A lucide icon name, resolved by the screen. */
  icon: 'Type' | 'Network' | 'Sigma' | 'Image' | 'StickyNote'
  /** Message key of the kind's name, in both locales. */
  labelKey: string
}

export const REGION_STYLES: Record<RegionKind, RegionStyle> = {
  text: { color: '#6366f1', pattern: 'solid', icon: 'Type', labelKey: 'l6.ink.regions.kind.text' },
  diagram: {
    color: '#0ea5e9',
    pattern: 'dashed',
    icon: 'Network',
    labelKey: 'l6.ink.regions.kind.diagram',
  },
  math: {
    color: '#f59e0b',
    pattern: 'dotted',
    icon: 'Sigma',
    labelKey: 'l6.ink.regions.kind.math',
  },
  figure: {
    color: '#10b981',
    pattern: 'double',
    icon: 'Image',
    labelKey: 'l6.ink.regions.kind.figure',
  },
  margin: {
    color: '#f43f5e',
    pattern: 'dash-dot',
    icon: 'StickyNote',
    labelKey: 'l6.ink.regions.kind.margin',
  },
}

/** SVG `stroke-dasharray` for a pattern at a given line width. `double` is drawn as a second outline by the screen. */
export function patternDash(pattern: RegionPattern, width = 2): string | undefined {
  switch (pattern) {
    case 'dashed':
      return `${width * 4} ${width * 3}`
    case 'dotted':
      return `${width} ${width * 2}`
    case 'dash-dot':
      return `${width * 5} ${width * 2} ${width} ${width * 2}`
    default:
      return undefined
  }
}

/**
 * What a kind changes besides its look. These are the kind-aware rules the screen and the exporters read, so a
 * kind never means one thing on the page and another in the export.
 *
 * - `searchByText`: the recognised or typed text inside the region is indexed with the label (ZNE-003 rule 2).
 *   A figure or a margin note is found by its label only, because the writing inside a figure is a drawing.
 * - `exportAsImage`: the region is exported as an image with its label as caption and alt text (ZNE-004).
 *   A margin note travels as text, in the list, so it is not cropped out of its page as a picture.
 * - `suggestable`: automatic suggestions (ZNE-006) offer this kind. A margin is never suggested, because
 *   it is a decision about where the page's body ends.
 */
export const KIND_BEHAVIOUR: Record<
  RegionKind,
  { searchByText: boolean; exportAsImage: boolean; suggestable: boolean }
> = {
  text: { searchByText: true, exportAsImage: false, suggestable: true },
  diagram: { searchByText: true, exportAsImage: true, suggestable: true },
  math: { searchByText: true, exportAsImage: true, suggestable: true },
  figure: { searchByText: false, exportAsImage: true, suggestable: true },
  margin: { searchByText: false, exportAsImage: false, suggestable: false },
}
