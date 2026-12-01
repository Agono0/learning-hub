/**
 * @file page.ts
 * @description How a page turn animates, and what it does when motion is reduced (spec 16.70 TRN-003).
 *
 * A page turn is the most repeated animation in a reading app: it runs on every page, so it is the one
 * most likely to make the app feel slow, and the one a reader with motion sensitivity meets most often.
 * The default is a fade because it is the least assuming, and reduced motion means instant rather than
 * quicker.
 */

import type { Transition } from './catalog'

/** What the reader can choose for page turns (rule 1). */
export type PageTurnStyle = 'slide' | 'fade' | 'none'

/** The styles the setting offers. */
export const PAGE_TURN_STYLES: readonly PageTurnStyle[] = ['fade', 'slide', 'none']

/** Fade is the default, because it carries no direction and no distance (rule 2). */
export const DEFAULT_PAGE_TURN: PageTurnStyle = 'fade'

/**
 * The style a page turn uses (rules 3 and 4): the reader's choice, unless motion is reduced, in which
 * case the turn is instant whatever they chose.
 */
export function pageTurnStyle(chosen: PageTurnStyle, reducedMotion: boolean): PageTurnStyle {
  if (reducedMotion) return 'none'
  return PAGE_TURN_STYLES.includes(chosen) ? chosen : DEFAULT_PAGE_TURN
}

/** How long a page turn takes, which is zero for `none` (rule 4). */
export function pageTurnMs(transition: Transition, reducedMotion: boolean): number {
  if (pageTurnStyle(DEFAULT_PAGE_TURN, reducedMotion) === 'none') return 0
  return reducedMotion ? 0 : transition.ms
}
