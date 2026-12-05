/**
 * Highlight colours and what they mean (spec 18.03, ANN-004).
 *
 * Four colours, each with a name and an optional meaning the reader sets ("definition", "exam", "ask
 * later"). The rules that make this more than a swatch list:
 *
 *  - the four defaults are distinguishable in greyscale (rule 1), so a reader who does not see colour
 *    still sees four different highlights;
 *  - a colour never carries meaning alone (rule 3): the legend names it, and the name is what a screen
 *    reader announces;
 *  - a highlight must sit at most 1.4:1 against the page (rule 4), which is what keeps black text on top
 *    of it readable — a "highlight" that darkens the text is a wall, not a highlighter.
 *
 * The contrast maths reuses `checkWcagContrast` for the pass/fail question so this module does not carry
 * a second opinion about what a ratio means; the ratio itself is computed here because WCAG's luminance
 * formula is the one that decides greyscale order too.
 */

/** The four slots. Names are stable ids; the visible name is translated by the caller. */
export const HIGHLIGHT_SLOTS = ['yellow', 'green', 'blue', 'pink'] as const

export type HighlightSlot = (typeof HIGHLIGHT_SLOTS)[number]

export interface HighlightColor {
  slot: HighlightSlot
  /** The highlight fill, as `#rrggbb`. */
  hex: string
  /** The reader's own meaning for this colour, or empty when they have not set one. */
  meaning: string
}

/**
 * The defaults. Chosen so the four land at roughly 0.90, 0.82, 0.77 and 0.70 relative luminance: far
 * enough apart to tell them apart in greyscale, and all of them under 1.4:1 against white so text on top
 * stays readable (rules 1 and 4). The gap between green and blue is the smallest of the three, which is
 * the price of keeping every one of them light enough to write on.
 */
export const DEFAULT_HIGHLIGHT_PALETTE: readonly HighlightColor[] = [
  { slot: 'yellow', hex: '#fdf6b2', meaning: '' },
  { slot: 'green', hex: '#d6f2c9', meaning: '' },
  { slot: 'blue', hex: '#cfe7fb', meaning: '' },
  { slot: 'pink', hex: '#f3d2e0', meaning: '' },
]

/** The most a highlight may contrast with the page it sits on (ANN-004 rule 4). */
export const MAX_HIGHLIGHT_CONTRAST = 1.4

/** The longest meaning a colour may carry, so the legend stays a legend. */
export const MAX_MEANING_CHARS = 40

/** The smallest greyscale gap two default colours may have (ANN-004 rule 1). */
export const MIN_GREYSCALE_GAP = 0.04

const HEX_RE = /^#[0-9a-f]{6}$/i

/** WCAG relative luminance, which is also the greyscale value of a colour. */
export function relativeLuminance(hex: string): number {
  if (!HEX_RE.test(hex)) return NaN
  const value = hex.slice(1)
  const channels = [0, 2, 4].map((i) => Number.parseInt(value.slice(i, i + 2), 16) / 255)
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!
}

/** WCAG contrast ratio between two colours, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  if (Number.isNaN(la) || Number.isNaN(lb)) return NaN
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

export type HighlightColorRefusal = 'format' | 'contrast'

export type HighlightColorCheck =
  | { ok: true; hex: string; contrast: number }
  | { ok: false; error: HighlightColorRefusal; contrast: number }

/**
 * Whether a colour may be used as a highlight on a page of `pageBg` (rule 5). A custom colour that is
 * too dark is refused rather than silently dimmed: the reader picked it, and the reason they cannot have
 * it is that their text would stop being readable.
 */
export function checkHighlightColor(hex: string, pageBg = '#ffffff'): HighlightColorCheck {
  const normalized = hex.trim().toLowerCase()
  if (!HEX_RE.test(normalized)) return { ok: false, error: 'format', contrast: NaN }
  const contrast = contrastRatio(normalized, pageBg)
  if (!(contrast <= MAX_HIGHLIGHT_CONTRAST)) {
    return { ok: false, error: 'contrast', contrast }
  }
  return { ok: true, hex: normalized, contrast }
}

/** True when every colour in the list is far enough from the others in greyscale (rule 1). */
export function distinctInGreyscale(
  colors: readonly { hex: string }[],
  minGap = MIN_GREYSCALE_GAP,
): boolean {
  const values = colors
    .map((c) => relativeLuminance(c.hex))
    .filter((v) => !Number.isNaN(v))
    .sort((a, b) => a - b)
  if (values.length !== colors.length) return false
  for (let i = 1; i < values.length; i++) {
    if (values[i]! - values[i - 1]! < minGap) return false
  }
  return true
}

/** Set one colour's meaning, trimmed and capped; an empty meaning clears it. */
export function withMeaning(
  palette: readonly HighlightColor[],
  slot: HighlightSlot,
  meaning: string,
): HighlightColor[] {
  const clean = meaning.replace(/\s+/g, ' ').trim().slice(0, MAX_MEANING_CHARS)
  return palette.map((c) => (c.slot === slot ? { ...c, meaning: clean } : c))
}

/** Replace one colour's hex, refusing a colour that would make the text unreadable (rule 5). */
export function withColor(
  palette: readonly HighlightColor[],
  slot: HighlightSlot,
  hex: string,
  pageBg = '#ffffff',
): { palette: HighlightColor[]; error: HighlightColorRefusal | null } {
  const check = checkHighlightColor(hex, pageBg)
  if (!check.ok) return { palette: [...palette], error: check.error }
  return {
    palette: palette.map((c) => (c.slot === slot ? { ...c, hex: check.hex } : c)),
    error: null,
  }
}

/**
 * The label a swatch announces: the colour's name, then its meaning when the reader gave one, because a
 * colour must never be the only thing carrying meaning (rule 3).
 */
export function swatchLabel(color: HighlightColor, name: string): string {
  return color.meaning === '' ? name : `${name}: ${color.meaning}`
}
