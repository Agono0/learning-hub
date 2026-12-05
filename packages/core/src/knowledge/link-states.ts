/**
 * What a link shows when its target is missing or private (spec 05 KNW-641). Pure.
 *
 * Rules, all from KNW-641:
 *   - a missing target shows the title text in a broken style;
 *   - a private target shows "Private note" with a lock;
 *   - neither leaks the real title;
 *   - card mode degrades to inline for both;
 *   - a fix action is offered for a missing target only;
 *   - the broken style is not colour only: it carries a word and a screen reader label;
 *   - the state clears when the target appears.
 */

export const TARGET_STATES = ['ok', 'missing', 'private'] as const

export type TargetState = (typeof TARGET_STATES)[number]

export interface TargetView {
  state: TargetState
  /** What the link reads. Never the real title of a private target. */
  text: string
  /** True for a missing target: the broken style, which is not colour only. */
  broken: boolean
  /** True for a private target: the lock. */
  locked: boolean
  /** False for missing and private targets, so card mode degrades to inline. */
  cardAllowed: boolean
  /** True when the editor may offer to create the note. */
  offersFix: boolean
  /** The catalog key a screen reader reads for this state, or null when the link reads normally. */
  screenReaderKey: string | null
}

export function isTargetState(value: string): value is TargetState {
  return (TARGET_STATES as readonly string[]).includes(value)
}

export interface TargetViewInput {
  state: TargetState
  /** The text the writer typed, which is all a missing target has. */
  requestedText: string
  /** The target's real title, used only when the target is present. */
  title: string
  /** The translated "Private note" label, passed in so this stays pure. */
  privateLabel: string
}

export function targetView(input: TargetViewInput): TargetView {
  if (input.state === 'private') {
    return {
      state: 'private',
      text: input.privateLabel,
      broken: false,
      locked: true,
      cardAllowed: false,
      offersFix: false,
      screenReaderKey: 'link.state.private',
    }
  }
  if (input.state === 'missing') {
    return {
      state: 'missing',
      text: input.requestedText,
      broken: true,
      locked: false,
      cardAllowed: false,
      offersFix: true,
      screenReaderKey: 'link.state.missing',
    }
  }
  return {
    state: 'ok',
    text: input.title || input.requestedText,
    broken: false,
    locked: false,
    cardAllowed: true,
    offersFix: false,
    screenReaderKey: null,
  }
}

/** Rule 8: a link that was broken stops being broken the moment its target exists. */
export function stateAfterTargetAppears(
  view: TargetView,
  input: Omit<TargetViewInput, 'state'>,
): TargetView {
  if (view.state === 'ok') return view
  if (view.state === 'private') return view
  return targetView({ ...input, state: 'ok' })
}

/** The label keys this module can ask for, so a missing translation is a test failure. */
export function targetStateLabelKeys(): string[] {
  return ['link.state.missing', 'link.state.private', 'link.state.fix']
}
