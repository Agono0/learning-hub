import './tasks-lane-catalogs'
/**
 * Keyboard route for the planner board (spec 69 AXS-104 rule 4). A learner picks a task from the
 * Unscheduled tray with a real button, then presses a real "Schedule here" button on a day. The
 * helpers only choose the words, so the component stays a thin view and the words are testable.
 */

/** Translates a key with params; the board passes its translator in. */
export type Translate = (key: string, params?: Record<string, string>) => string

/** The hint under the tray: what to do next, given the task (if any) the learner picked. */
export function pickHint(t: Translate, selectedTitle: string | null): string {
  return selectedTitle === null
    ? t('planner.board.hintPick')
    : t('planner.board.hintChosen', { title: selectedTitle })
}

/** The accessible name of a tray chip. Its selected state is announced by aria-pressed. */
export function trayChipLabel(t: Translate, title: string): string {
  return t('planner.board.trayItemAria', { title })
}

/** The accessible name of a day's button, so a list of seven identical buttons is told apart. */
export function dayButtonLabel(t: Translate, title: string, day: string): string {
  return t('planner.board.dayButtonAria', { title, day })
}

/**
 * A day button can only schedule something when a task is picked. It is disabled otherwise, so a
 * keyboard user is never handed a control that does nothing.
 */
export function dayButtonEnabled(selectedTaskId: number | null): boolean {
  return selectedTaskId !== null
}
