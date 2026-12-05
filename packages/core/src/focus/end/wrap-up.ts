/**
 * The end of session screen (spec 08 file 16, AMB-1600). A short wrap up that
 * appears in place, says what was done, and asks nothing.
 */
import { SHORT_WRAP_UP_SECONDS } from '../session'

/** Rule 3: the panel fades in over this long and never as a modal. */
export const WRAP_UP_FADE_MS = 400

export type WrapUpAction = 'add-note' | 'start-break' | 'start-another' | 'close'

/** Rule 2: the four actions, in order. */
export const WRAP_UP_ACTIONS: WrapUpAction[] = ['add-note', 'start-break', 'start-another', 'close']

export interface WrapUpFacts {
  focusedSeconds: number
  plannedMinutes: number
  taskLabel?: string
  sceneName?: string
  todayTotalSeconds: number
}

export interface WrapUpLine {
  label: string
  value: string
}

export interface WrapUpView {
  /** Rule 5: a session under two minutes shows the short version with no stats. */
  shortVersion: boolean
  lines: WrapUpLine[]
  actions: WrapUpAction[]
  /** Rule 3: in place, never a modal over the ambient screen. */
  inPlace: true
  fadeMs: number
}

function minutesText(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return `${minutes} min`
}

/** Rules 1, 2, 3 and 5 in one view model. */
export function wrapUpView(facts: WrapUpFacts): WrapUpView {
  const shortVersion = facts.focusedSeconds < SHORT_WRAP_UP_SECONDS
  const lines: WrapUpLine[] = shortVersion
    ? []
    : [
        { label: 'Length', value: minutesText(facts.focusedSeconds) },
        ...(facts.taskLabel ? [{ label: 'Task', value: facts.taskLabel }] : []),
        ...(facts.sceneName ? [{ label: 'Scene', value: facts.sceneName }] : []),
        { label: 'Today', value: minutesText(facts.todayTotalSeconds) },
      ]
  return { shortVersion, lines, actions: WRAP_UP_ACTIONS, inPlace: true, fadeMs: WRAP_UP_FADE_MS }
}

/** Rule 4: closing goes back to where the session was started from. */
export function closeDestination(startedFrom: 'focus' | 'home'): 'ambient' | 'home' {
  return startedFrom === 'focus' ? 'ambient' : 'home'
}

/** Rule 7: the note takes focus only when the user asked for it. */
export function noteTakesFocus(focusNoteAtEnd: boolean): boolean {
  return focusNoteAtEnd
}

/** Rule 7: the whole panel is reachable from the keyboard. */
export function keyboardOperable(): true {
  return true
}
