/**
 * A page's own accent colour (DSG-13200..13202).
 *
 * A page may carry one accent from the app's own steps. It reaches headings and links through one
 * custom property and nothing else: no surface, no border, no paragraph text. A block that sets its
 * own colour keeps it. When an accent does not read on the page's surface, the page uses the app's
 * own pair instead and the stored colour stays exactly as the person chose it, with no warning and
 * no block on opening. Print uses the same accent the screen uses.
 */

export interface AccentStep {
  /** The token name stored on the page. */
  name: string
  /** The colour the step paints. */
  value: string
}

/** Rule 7: only the app's own steps are offered, never a free colour. */
export const PAGE_ACCENT_STEPS: readonly AccentStep[] = [
  { name: 'indigo', value: '#4f46e5' },
  { name: 'teal', value: '#0f766e' },
  { name: 'amber', value: '#b45309' },
  { name: 'rose', value: '#be123c' },
  { name: 'slate', value: '#475569' },
]

/** The app's own pair, used when a page's accent does not read on its surface (DSG-13201.1). */
export const DEFAULT_ACCENT = { name: 'indigo', value: '#4f46e5' } as const

/** Text must reach this ratio against the surface (DSG-1200). */
export const MIN_CONTRAST = 4.5

export function accentStep(name: string | null | undefined): AccentStep | null {
  if (!name) return null
  return PAGE_ACCENT_STEPS.find((step) => step.name === name) ?? null
}

function channels(hex: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return null
  const value = parseInt(match[1], 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function luminance(hex: string): number | null {
  const rgb = channels(hex)
  if (!rgb) return null
  const [r, g, b] = rgb.map((channel) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: string, b: string): number {
  const first = luminance(a)
  const second = luminance(b)
  if (first === null || second === null) return 1
  const light = Math.max(first, second)
  const dark = Math.min(first, second)
  return (light + 0.05) / (dark + 0.05)
}

export interface PageAccent {
  /** The colour the page paints, which may be the app's pair. */
  color: string
  /** The colour stored on the page, untouched. */
  stored: string | null
  /** True when the stored colour failed the rule and the app's pair is in use. */
  fellBack: boolean
  /** The custom properties the page sets. Headings and links read these and nothing else. */
  vars: Record<string, string>
}

/**
 * Rules 1, 2, 4 and 5 and the fallback of DSG-13201: resolve a stored accent against a surface
 * without ever changing what is stored.
 */
export function pageAccent(stored: string | null | undefined, surface: string): PageAccent {
  const step = accentStep(stored)
  if (!step)
    return {
      color: DEFAULT_ACCENT.value,
      stored: stored ?? null,
      fellBack: false,
      vars: { '--page-accent': DEFAULT_ACCENT.value },
    }
  const reads = contrastRatio(step.value, surface) >= MIN_CONTRAST
  const color = reads ? step.value : DEFAULT_ACCENT.value
  return { color, stored: step.name, fellBack: !reads, vars: { '--page-accent': color } }
}

/** Rule 3: a block's own colour wins over the page's accent. */
export function accentForBlock(
  blockColor: string | null | undefined,
  page: PageAccent,
): string | null {
  return blockColor ?? page.color
}

/** Rule 5 of DSG-13202: the sheet uses the same accent the screen uses. */
export function printAccent(accent: PageAccent): string {
  return accent.color
}
