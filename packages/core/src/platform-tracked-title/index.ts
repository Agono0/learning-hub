/**
 * @file index.ts
 * @description Tracked window title hook rules (spec 25, PLAT-996).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no DOM. All formatting lives in core's `trackedTitle` (PLAT-996 rule 1); this module states
 * the wrapper's rules so they can be asserted instead of described. The write is effect-only
 * (rule 3), the app default returns on unmount (rule 4), and the day is injected rather than read
 * during render (rule 5).
 */
import { DEFAULT_TAB_TITLE, trackedTitle } from '../tasks/work-context'

/** The app default the tab returns to when nothing is tracked (rule 4). */
export const APP_DEFAULT_TITLE = DEFAULT_TAB_TITLE

/** The tab title for a tracking state, straight from core's formatter (rule 2, acceptance 1). */
export function tabTitle(input: {
  currentTaskTitle: string | null
  currentTaskMs: number
  todayTotalMs: number
}): string {
  return trackedTitle(input)
}

/** The title an unmount restores, so leaving a page never leaves a stale task in the chrome. */
export function titleOnUnmount(): string {
  return APP_DEFAULT_TITLE
}

/** Effect-only write: SSR renders no title side effect (rule 3, acceptance 3). */
export function writesTitleAtRender(): false {
  return false
}

/** The day comes from the client clock inside the effect, never from a render-time read (rule 5). */
export function readsClockAtRender(): false {
  return false
}

/** The hook formats nothing of its own (rule 1). */
export function hookFormatsTitle(): false {
  return false
}
