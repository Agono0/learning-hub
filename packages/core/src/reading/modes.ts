/**
 * Reading modes: skim and study (spec 18/30 PRG-005).
 *
 * The mode is per document and changes what the reader shows: skim collapses body text and keeps headings and
 * highlights, study opens the notes pane beside the text. Switching modes keeps the reading position, because the
 * reader is in the middle of a page and a mode switch is not a request to be sent back to the top. The modes are
 * named in text, never by an icon alone, and a keyboard toggle exists for both.
 */

export type ReadingMode = 'skim' | 'study'

export const READING_MODES: readonly ReadingMode[] = ['skim', 'study']

export interface ModeState {
  mode: ReadingMode
  /** The position that survives a mode switch. */
  position: { page?: number | null; offset?: number | null; percent: number }
  /** In skim, whether the body is collapsed. Collapsing is the reader's choice, not the mode's. */
  bodyCollapsed: boolean
}

export function modeLabelKey(mode: ReadingMode): string {
  return mode === 'skim' ? 'l6.modes.skim' : 'l6.modes.study'
}

export function initialMode(mode: ReadingMode = 'study'): ModeState {
  return { mode, position: { percent: 0 }, bodyCollapsed: mode === 'skim' }
}

/**
 * Switching keeps the position and only changes what is shown. Skim arrives with the body collapsed, because that
 * is the point of it; the reader can open it again without leaving the mode.
 */
export function switchMode(state: ModeState, mode: ReadingMode): ModeState {
  return { ...state, mode, bodyCollapsed: mode === 'skim' ? true : false }
}

export function toggleBody(state: ModeState): ModeState {
  return { ...state, bodyCollapsed: !state.bodyCollapsed }
}

/** The keyboard toggle: one key flips between the two modes, keeping the position. */
export function toggleMode(state: ModeState): ModeState {
  return switchMode(state, state.mode === 'skim' ? 'study' : 'skim')
}

export interface ModeView {
  /** What the reader renders: headings and highlights only, or text with notes. */
  showBody: boolean
  showNotes: boolean
  position: ModeState['position']
  labelKey: string
}

export function modeView(state: ModeState): ModeView {
  return {
    showBody: state.mode === 'study' || !state.bodyCollapsed,
    showNotes: state.mode === 'study',
    position: state.position,
    labelKey: modeLabelKey(state.mode),
  }
}
