/**
 * Meaning that must survive without hue (MKT-401).
 *
 * AS BUILT: colour parsing, OKLab distance and contrast stay in design-systems/color.ts. This module
 * adds the grayscale advisory, the pattern a chart series keeps, the non colour emphasis a mark
 * offers, and the rule that an advisory is advice and never a block.
 */

import { deltaE, requireColor, type Rgb } from './color'

/** Two status colours closer than this in OKLab are hard to tell apart in grayscale. */
export const STATUS_MIN_DISTANCE = 0.05

export interface StatusToken {
  /** Token id, so an advisory can link to the pair it names. */
  id: string
  value: string
}

export interface GrayscaleAdvisory {
  pair: [string, string]
  distance: number
  /** Advisory only: nothing is blocked by this (rule 5). */
  blocking: false
  key: 'design.grayscale.closeStatus'
}

function luma(rgb: Rgb): number {
  const channel = (value: number): number => {
    const scaled = value / 255
    return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b)
}

/** The gray a colour becomes when hue is removed, so a preview can be checked without colour. */
export function toGrayscale(rgb: Rgb): Rgb {
  const y = luma(rgb)
  const srgb = y <= 0.0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - 0.055
  const value = Math.round(Math.min(1, Math.max(0, srgb)) * 255)
  return { r: value, g: value, b: value }
}

/** How far apart two colours look once both are gray. */
export function grayscaleDistance(a: Rgb, b: Rgb): number {
  return deltaE(toGrayscale(a), toGrayscale(b))
}

/**
 * Rules 5 and 7: an advisory per status pair that is too close in grayscale, carrying the token ids
 * so the panel can link to the pair. Never a block.
 */
export function statusAdvisories(
  statuses: readonly StatusToken[],
  minDistance = STATUS_MIN_DISTANCE,
): GrayscaleAdvisory[] {
  const advisories: GrayscaleAdvisory[] = []
  for (let i = 0; i < statuses.length; i += 1) {
    for (let j = i + 1; j < statuses.length; j += 1) {
      const left = statuses[i]
      const right = statuses[j]
      let distance: number
      try {
        distance = grayscaleDistance(requireColor(left.value), requireColor(right.value))
      } catch {
        continue
      }
      if (distance < minDistance) {
        advisories.push({
          pair: [left.id, right.id],
          distance: Math.round(distance * 1000) / 1000,
          blocking: false,
          key: 'design.grayscale.closeStatus',
        })
      }
    }
  }
  return advisories
}

export interface ChartSeries {
  index: number
  /** A pattern is always present and cannot be removed by a design (rule 2). */
  pattern: 'solid' | 'diagonal' | 'dots' | 'crosshatch'
  removable: false
}

const PATTERNS: ChartSeries['pattern'][] = ['solid', 'diagonal', 'dots', 'crosshatch']

/** Rule 2: every chart series carries a pattern as well as a colour. */
export function chartSeries(count: number): ChartSeries[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => ({
    index,
    pattern: PATTERNS[index % PATTERNS.length],
    removable: false as const,
  }))
}

export type MarkEmphasis = 'underline' | 'weight'

/**
 * Rule 4: when a mark colour fails against text, the editor offers a non colour emphasis instead of
 * leaving the mark to rely on hue.
 */
export function markOptions(markColorFails: boolean): MarkEmphasis[] {
  return markColorFails ? ['underline', 'weight'] : []
}

/** Rule 3 and rule 6: the toggle is available in the editor and the check joins the preflight. */
export function grayscaleToggle(): { available: true; inPreflight: true; blocking: false } {
  return { available: true, inPreflight: true, blocking: false }
}
