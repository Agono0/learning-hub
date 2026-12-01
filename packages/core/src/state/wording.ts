/**
 * How a toggle states what it is set to (BIN-001).
 *
 * A switch that shows only a colour says nothing to a screen reader and little to anyone reading a
 * screenshot. Every toggle names the feature and then states its value in words, the same way
 * everywhere in the app, and the wording is lintable so a label without a state cannot ship.
 *
 * What it does not do: it does not render the control. It produces the text and the lint result.
 */

/** The two states a binary setting has. */
export type ToggleState = 'on' | 'off'

/** The words a locale uses for the two states. */
export interface StateWords {
  on: string
  off: string
}

/** English state words; a caller passes its own for another locale. */
export const EN_STATE_WORDS: StateWords = { on: 'On', off: 'Off' }

/** What a toggle says: the feature, then its state. */
export interface ToggleWording {
  label: string
  stateWord: string
  text: string
}

/**
 * The text for one toggle (rules 1, 2 and 4).
 *
 * `Notifications: On` rather than a bare `Notifications`, and the state word comes from one place so
 * every switch in the app says it the same way.
 */
export function toggleWording(
  label: string,
  state: ToggleState,
  words: StateWords = EN_STATE_WORDS,
): ToggleWording {
  const stateWord = state === 'on' ? words.on : words.off
  return { label: label.trim(), stateWord, text: `${label.trim()}: ${stateWord}` }
}

/** One lint result. */
export interface WordingProblem {
  code: 'state_missing' | 'state_color_only' | 'double_negative'
  label: string
}

/** What the lint is given: a label, whether a state word is shown, and whether colour carries it. */
export interface WordingInput {
  label: string
  stateWord: string | null
  /** True when the only indication of the state is a colour or a switch position. */
  colorOnly?: boolean
}

/**
 * Lint one toggle label (rules 2, 3 and 5).
 *
 * Three failures, each with its own code so a test and a build can name it: no state word at all, a
 * state carried only by colour, and a double negative such as a "Disable notifications" label whose
 * state reads `Off`. `Notifications: On` and `Dark mode off` both pass.
 */
export function lintWording(input: WordingInput): WordingProblem[] {
  const problems: WordingProblem[] = []
  const label = input.label.trim()
  if (input.colorOnly === true) {
    problems.push({ code: 'state_color_only', label })
  } else if (input.stateWord === null || input.stateWord.trim() === '') {
    problems.push({ code: 'state_missing', label })
  }
  const stateWord = (input.stateWord ?? '').trim().toLowerCase()
  const negativeLabel = /\b(disable|disabled|never|not)\b/i.test(label)
  if (negativeLabel && (stateWord === 'off' || stateWord === 'disabled')) {
    problems.push({ code: 'double_negative', label })
  }
  return problems
}
