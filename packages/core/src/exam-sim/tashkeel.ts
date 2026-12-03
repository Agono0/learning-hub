/**
 * Learning HUB: tashkeel display modes for exam passages (ARE-066, under
 * ARE-015). A learner can read a passage with the author's diacritics, without
 * them, or exactly as authored.
 *
 * Display only. Nothing here edits or returns stored text for saving, and the
 * option is scoped to one passage view for one session. The mode is never
 * remembered across passages and never touches the content itself.
 */
import { isArabicMark } from '../i18n/arabic-text'

export const TASHKEEL_MODES = ['original', 'full', 'none'] as const
export type TashkeelMode = (typeof TASHKEEL_MODES)[number]

/** Tatweel is not a diacritic, but it stretches text the same way for reading. */
const TATWEEL = '\u0640'
const SUPERSCRIPT_ALEF = '\u0670'

/** True when the text carries any mark at all (ARE-066 rule 3). */
export function carriesTashkeel(text: string): boolean {
  for (const ch of text) {
    if (isArabicMark(ch) || ch === SUPERSCRIPT_ALEF) return true
  }
  return false
}

/**
 * The text as shown with no diacritics (rule 2): the marks and the superscript
 * alef are dropped and tatweel is collapsed. Letters are left alone on purpose,
 * so alef with hamza stays alef with hamza and the reader still sees the same
 * word. This is the display half of the ARB-001 rules, not the matching fold.
 */
export function withoutTashkeel(text: string): string {
  let out = ''
  for (const ch of text) {
    if (isArabicMark(ch) || ch === SUPERSCRIPT_ALEF || ch === TATWEEL) continue
    out += ch
  }
  return out
}

export interface TashkeelOption {
  mode: TashkeelMode
  /** False means the control is shown disabled with its reason (rule 3). */
  available: boolean
  reason?: 'no-diacritics'
}

/**
 * What the passage toolbar offers for this text. "Full" is offered only when the
 * content actually carries marks: an unvowelled passage is never auto-vowelled
 * by a third-party service, so the control is disabled instead (rule 3).
 */
export function tashkeelOptions(text: string): TashkeelOption[] {
  const vowelled = carriesTashkeel(text)
  return TASHKEEL_MODES.map((mode) => {
    if (mode !== 'full') return { mode, available: true }
    return vowelled
      ? { mode, available: true }
      : { mode, available: false, reason: 'no-diacritics' as const }
  })
}

export interface TashkeelView {
  /** The mode actually in force. Asking for "full" on unvowelled text gives "original". */
  mode: TashkeelMode
  /** The text to render. Never a value to save. */
  text: string
  /** Set when the requested mode could not be honored. */
  fallbackReason?: 'no-diacritics'
}

/**
 * The passage as one view of it should render (rules 1 and 3). The stored text
 * goes in and comes back untouched inside `text` for "original" and "full"; for
 * "none" the marks are dropped for display. Asking for "full" on an unvowelled
 * passage falls back to "original" and says why, rather than inventing marks.
 */
export function tashkeelView(stored: string, mode: TashkeelMode): TashkeelView {
  if (mode === 'none') return { mode, text: withoutTashkeel(stored) }
  if (mode === 'full' && !carriesTashkeel(stored)) {
    return { mode: 'original', text: stored, fallbackReason: 'no-diacritics' }
  }
  return { mode, text: stored }
}
