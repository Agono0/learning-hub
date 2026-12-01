/**
 * The single key shortcut setting (spec 04 PGS-305 rules 1 and 2).
 *
 * A shortcut made of one printable key is only safe where a selection or a list has focus, and it is
 * off in a text field by definition and off entirely when the person turns the setting off. While an
 * input method is composing, no key acts.
 *
 * AS-BUILT: `./shortcut-help.ts` already answers the rest of PGS-305. `shortcutAllowed` refuses a
 * chord during an IME composition and inside a text field, `chordWords` speaks a chord in words for a
 * platform and a locale, `helpChordFor` stands a chord down under screen reader mode, and
 * `isSingleKeyChord` says whether a chord is one printable key. This module adds the setting gate the
 * spec asks for and nothing else.
 */
import { isSingleKeyChord } from './shortcut-help'

/** Where the key event landed. Only a selection or a list lets a single key act. */
export type ShortcutFocus = 'text-field' | 'selection' | 'list' | 'dialog' | 'page'

export interface SingleKeyInput {
  /** The person's Single key shortcuts setting. */
  settingOn: boolean
  focus: ShortcutFocus
  /** True while an input method is composing, which must swallow the key. */
  composing?: boolean
}

/** Whether a single printable key may act right now. */
export function singleKeyAllowed(input: SingleKeyInput): boolean {
  if (!input.settingOn) return false
  if (input.composing) return false
  if (input.focus === 'text-field') return false
  return input.focus === 'selection' || input.focus === 'list'
}

/** A chord is subject to the setting only when it has no modifier and is one printable character. */
export function needsSingleKeySetting(chord: string): boolean {
  return isSingleKeyChord(chord)
}
