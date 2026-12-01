/**
 * CAX-006: contrast, zoom and motion in the capture surfaces. Ratios are computed with the WCAG
 * formula over the hex values the pages carry; the thresholds come from the shared accessibility
 * module rather than a second copy (spec 17.10).
 */
import { checkWcagContrast } from '../../a11y/wcag'

export type PairKind = 'text' | 'boundary'

export interface ContrastPair {
  name: string
  fg: string
  bg: string
  kind: PairKind
  /** The ratio this pair is documented with, so a regression is visible. */
  expected: number
}

export const POPUP_PAIRS: ContrastPair[] = [
  { name: 'muted-on-bg', fg: '#b0b0c4', bg: '#09090f', kind: 'text', expected: 9.32 },
  { name: 'muted-on-card', fg: '#b0b0c4', bg: '#12121c', kind: 'text', expected: 8.73 },
  { name: 'placeholder-on-bg', fg: '#8a8aa3', bg: '#09090f', kind: 'text', expected: 5.9 },
  { name: 'green-on-card', fg: '#34d399', bg: '#12121c', kind: 'text', expected: 9.68 },
  { name: 'focus-ring-on-card', fg: '#a5b4fc', bg: '#12121c', kind: 'boundary', expected: 9.33 },
  { name: 'white-on-primary-start', fg: '#ffffff', bg: '#6366f1', kind: 'text', expected: 4.47 },
  { name: 'white-on-primary-end', fg: '#ffffff', bg: '#4f46e5', kind: 'text', expected: 6.29 },
  { name: 'input-border-on-bg', fg: '#2a2a40', bg: '#09090f', kind: 'boundary', expected: 1.42 },
  { name: 'input-border-on-card', fg: '#2a2a40', bg: '#12121c', kind: 'boundary', expected: 1.33 },
  { name: 'footnote-on-card', fg: '#71717a', bg: '#12121c', kind: 'text', expected: 3.85 },
]

function channel(value: number): number {
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null
  return {
    r: Number.parseInt(clean.slice(0, 2), 16) / 255,
    g: Number.parseInt(clean.slice(2, 4), 16) / 255,
    b: Number.parseInt(clean.slice(4, 6), 16) / 255,
  }
}

export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex)
  if (rgb === null) return 0
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b)
}

export function contrastBetween(fg: string, bg: string): number {
  const one = relativeLuminance(fg)
  const two = relativeLuminance(bg)
  const light = Math.max(one, two)
  const dark = Math.min(one, two)
  return (light + 0.05) / (dark + 0.05)
}

export interface ContrastAuditRow {
  name: string
  ratio: number
  kind: PairKind
  passes: boolean
}

/** Rules 1 to 3: every pair checked against its own threshold, boundaries at three. */
export function audit(pairs: readonly ContrastPair[] = POPUP_PAIRS): {
  rows: ContrastAuditRow[]
  failures: string[]
} {
  const rows = pairs.map((pair) => {
    const ratio = Math.round(contrastBetween(pair.fg, pair.bg) * 100) / 100
    const passes = checkWcagContrast(
      ratio,
      'AA',
      pair.kind === 'boundary' ? { isUiComponent: true } : {},
    )
    return { name: pair.name, ratio, kind: pair.kind, passes }
  })
  return { rows, failures: rows.filter((row) => !row.passes).map((row) => row.name) }
}

/** Rules 8 and 9: the two color fixes, and the motion and forced colors rules that are missing. */
export const PROPOSED_FIXES = {
  buttonGradientStart: '#5558e8',
  inputBorder: '#6b6b8f',
  footnoteText: '#8a8aa3',
} as const

export function fixedPairs(): ContrastPair[] {
  return POPUP_PAIRS.map((pair) => {
    if (pair.name === 'white-on-primary-start') {
      return { ...pair, bg: PROPOSED_FIXES.buttonGradientStart, expected: 5.32 }
    }
    if (pair.kind === 'boundary' && pair.name.startsWith('input-border')) {
      return { ...pair, fg: PROPOSED_FIXES.inputBorder }
    }
    if (pair.name === 'footnote-on-card') {
      return { ...pair, fg: PROPOSED_FIXES.footnoteText }
    }
    return pair
  })
}

export function motionRules(): {
  popupReduced: boolean
  blockedReduced: boolean
  forcedColors: boolean
} {
  return { popupReduced: true, blockedReduced: false, forcedColors: false }
}
