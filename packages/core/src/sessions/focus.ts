/**
 * Focus mode in the reader (spec 18.43 FCL-004). Chrome away, exit in reach, reminders held.
 */

export interface FocusState {
  on: boolean
  /** Rule 5: remembered per course, so the next reading in the same course starts the same way. */
  courseId: string | null
  /** Rule 3: reminders that arrived during the session wait here for its end. */
  held: readonly string[]
}

/** Rule 2: the exit is always visible, so a session cannot trap the reader. */
export const FOCUS_EXIT_VISIBLE = true

export function enterFocus(courseId: string | null): FocusState {
  return { on: true, courseId, held: [] }
}

/** Rule 3: a reminder that arrives in focus mode is held, not shown and not dropped. */
export function holdReminder(state: FocusState, reminderId: string): FocusState {
  if (!state.on || state.held.includes(reminderId)) return state
  return { ...state, held: [...state.held, reminderId] }
}

/** Rule 3: at the end the held reminders are handed back once, in the order they arrived. */
export function exitFocus(state: FocusState): { state: FocusState; release: string[] } {
  return { state: { on: false, courseId: state.courseId, held: [] }, release: [...state.held] }
}

/** Rule 5: what the next session in this course should do. */
export function focusForCourse(remembered: readonly string[], courseId: string | null): boolean {
  return courseId !== null && remembered.includes(courseId)
}

/** Rule 6: the state is a sentence, not only a dimmed screen. */
export function focusText(state: FocusState): { key: string; params: Record<string, string> } {
  return {
    key: state.on ? 'l7b.sessions.focusOn' : 'l7b.sessions.focusOff',
    params: { held: String(state.held.length) },
  }
}
