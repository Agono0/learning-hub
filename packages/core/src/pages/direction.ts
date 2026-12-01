/**
 * Surface direction and mirroring (DSG-304).
 *
 * A surface's direction comes from the page override, then the workspace default, then content
 * detection, then LTR. Geometry stays logical: x is counted from the inline start edge, so the same
 * stored layout renders mirrored in RTL without rewriting positions. Icons split into directional
 * ones that mirror and ones that must not, and text that must stay LTR inside an RTL surface is
 * listed explicitly.
 *
 * AS-BUILT: `../i18n/index.ts` derives direction from the locale (`directionFor`), and
 * `../layout-engine/grid.ts` mirrors boxes (`mirrorBox`). This module is the page-level resolution
 * those two need, including content detection.
 */

export type Direction = 'ltr' | 'rtl'
export type DirectionSetting = Direction | 'auto'

/** Logical grid width; x counts from the inline start edge (rule 3). */
export const DIRECTION_GRID_COLUMNS = 12
/** Detection samples the first 200 characters of the body (rule 2). */
export const DETECTION_SAMPLE_CHARS = 200
/** ... and switches to RTL only when at least 60 percent of letters are Arabic script (rule 2). */
export const ARABIC_LETTER_THRESHOLD = 0.6

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u
const LETTER = /\p{L}/u

/** Share of letters in `text` that are Arabic script; digits and punctuation are not letters. */
export function arabicLetterShare(text: string): number {
  let letters = 0
  let arabic = 0
  for (const char of text) {
    if (!LETTER.test(char)) continue
    letters += 1
    if (ARABIC_SCRIPT.test(char)) arabic += 1
  }
  return letters === 0 ? 0 : arabic / letters
}

/** Content detection over the first 200 characters (rule 2). */
export function detectDirection(content: string): Direction {
  const sample = [...content].slice(0, DETECTION_SAMPLE_CHARS).join('')
  return arabicLetterShare(sample) >= ARABIC_LETTER_THRESHOLD ? 'rtl' : 'ltr'
}

export interface DirectionInput {
  /** `pages.style.direction`. */
  page?: DirectionSetting
  /** `workspaces.settings.defaultDirection`. */
  workspace?: DirectionSetting
  /** Page body, used only when neither level decides. */
  content?: string
}

/** Resolution order: page override, workspace default, content detection, then LTR (rule 1). */
export function resolveDirection(input: DirectionInput): Direction {
  if (input.page === 'ltr' || input.page === 'rtl') return input.page
  if (input.workspace === 'ltr' || input.workspace === 'rtl') return input.workspace
  if (typeof input.content === 'string' && input.content.trim() !== '')
    return detectDirection(input.content)
  return 'ltr'
}

/** Logical x to a physical column. RTL mirrors, so the layout needs no rewriting (rule 3). */
export function logicalToPhysicalX(
  logicalX: number,
  width: number,
  direction: Direction,
  columns = DIRECTION_GRID_COLUMNS,
): number {
  return direction === 'rtl' ? columns - logicalX - width : logicalX
}

/** Icons that mirror with direction (rule 4). */
export const MIRRORED_ICONS = [
  'back-arrow',
  'forward-arrow',
  'chevron-back',
  'indent',
  'outdent',
  'list-marker',
  'progress-direction',
] as const
/** Icons that must not mirror: a clock is a clock in both directions (rule 4). */
export const NON_MIRRORED_ICONS = [
  'clock',
  'check',
  'play',
  'pause',
  'skip-forward',
  'brand-mark',
  'search',
  'settings',
] as const

export type IconName = string

/** True when the icon is flipped for RTL; unknown icons never flip by accident. */
export function iconMirrors(name: IconName, direction: Direction): boolean {
  if (direction !== 'rtl') return false
  if ((NON_MIRRORED_ICONS as readonly string[]).includes(name)) return false
  return (MIRRORED_ICONS as readonly string[]).includes(name)
}

/** A time axis always runs left to right, in both directions (rule 5). */
export function timeAxisDirection(): 'ltr' {
  return 'ltr'
}

/** The y axis stays on the left unless the user asks otherwise (rule 5). */
export function yAxisSide(direction: Direction, userAskedRight = false): 'left' | 'right' {
  if (userAskedRight) return 'right'
  return 'left'
}

export type StayLtrKind = 'code' | 'url' | 'path' | 'formula' | 'phone'
export const STAY_LTR_KINDS: readonly StayLtrKind[] = ['code', 'url', 'path', 'formula', 'phone']

/** Code, URLs, file paths, formulas and phone numbers stay LTR inside an RTL surface (rule 6). */
export function staysLtr(kind: string): kind is StayLtrKind {
  return (STAY_LTR_KINDS as readonly string[]).includes(kind)
}

/** Per-block bidi isolation, so a Latin word cannot reorder the sentence around it (rule 7). */
export function isolateBlock(text: string): string {
  return `\u2068${text}\u2069`
}

export interface PageOrderShape {
  /** Block ids in document order. */
  blockOrder: readonly string[]
  /** Any stored content the caller wants proven unchanged. */
  content: string
}

/** Changing direction never changes stored content or block order (rule 8). */
export function directionChangeKeepsContent(page: PageOrderShape, next: Direction): PageOrderShape {
  void next
  return { blockOrder: [...page.blockOrder], content: page.content }
}
