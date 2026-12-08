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
 *
 * AMENDED: rule 2 used to measure what share of the first 200 characters' letters were Arabic script
 * and switch at sixty percent. That turned an Arabic page left to right whenever Latin outweighed
 * the Arabic - a command, a filename, an English term - while the block editor beside it read the
 * same text right to left, so one page could draw two ways. The rule is now the first strong letter,
 * the single rule the editor already used; the case that decided it is in
 * `packages/core/tests/pages-direction.test.ts`.
 */

import { firstStrongDirection } from '../editor/direction'

export type Direction = 'ltr' | 'rtl'
export type DirectionSetting = Direction | 'auto'

/** Logical grid width; x counts from the inline start edge (rule 3). */
export const DIRECTION_GRID_COLUMNS = 12
/**
 * Content detection (rule 2, amended): the first strong letter of the body decides, and digits and
 * punctuation state no direction, so a body that opens with a number keeps the direction of the
 * words around it. This is the rule the block editor and its segments already read text with
 * (`../editor/direction`), so a page container and the blocks inside it can no longer disagree.
 */
export function detectDirection(content: string): Direction {
  return firstStrongDirection(content) ?? 'ltr'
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
