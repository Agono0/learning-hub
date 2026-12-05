/**
 * Learning HUB — optional vim style keys (KLM-004).
 *
 * Off by default, and never in a text field: a reader who turns it on gets
 * j/k/h/l, gg and G, x and dd on lists, and `/` to search. The map is data, so
 * a duplicate binding is a test failure rather than a surprise.
 *
 * Owner note: the shortcut layer (`packages/core/src/platform-input/shortcuts.ts`)
 * owns what fires while a text field is focused, and the command layer
 * (`packages/core/src/commands/keymap.ts`) owns the default keymap. This module
 * only describes the optional layer and refuses to apply it where it would
 * fight either.
 */
import { shortcutFires } from '../platform-input/shortcuts'

export interface VimBinding {
  keys: string
  /** Command id in the existing command catalog. */
  commandId: string
  /** Catalog key for the hint shown in the cheatsheet. */
  hintKey: string
}

export const VIM_BINDINGS: readonly VimBinding[] = [
  { keys: 'j', commandId: 'list.down', hintKey: 'klm.vim.down' },
  { keys: 'k', commandId: 'list.up', hintKey: 'klm.vim.up' },
  { keys: 'h', commandId: 'nav.back', hintKey: 'klm.vim.left' },
  { keys: 'l', commandId: 'nav.forward', hintKey: 'klm.vim.right' },
  { keys: 'gg', commandId: 'list.first', hintKey: 'klm.vim.first' },
  { keys: 'G', commandId: 'list.last', hintKey: 'klm.vim.last' },
  { keys: 'x', commandId: 'list.toggleSelect', hintKey: 'klm.vim.toggle' },
  { keys: 'dd', commandId: 'list.deleteSelected', hintKey: 'klm.vim.delete' },
  { keys: '/', commandId: 'search.open', hintKey: 'klm.vim.search' },
]

export const VIM_PREFERENCE_ID = 'keyboard.vim-keys'

/**
 * The bindings that may fire right now. A text field or a focused editor
 * suppresses the whole layer: typing `j` in a note must never move a cursor
 * somewhere else.
 */
export function activeVimBindings(
  enabled: boolean,
  textFieldFocused: boolean,
): readonly VimBinding[] {
  if (!enabled) return []
  if (!shortcutFires({ editing: false }, textFieldFocused)) return []
  return VIM_BINDINGS
}

/** Two bindings on one key would be ambiguous; this names the offenders. */
export function vimConflicts(bindings: readonly VimBinding[] = VIM_BINDINGS): string[] {
  const seen = new Map<string, number>()
  const conflicts: string[] = []
  for (const binding of bindings) {
    const count = (seen.get(binding.keys) ?? 0) + 1
    seen.set(binding.keys, count)
    if (count === 2) conflicts.push(binding.keys)
  }
  return conflicts
}

/** A two key binding needs a window before the first key stands alone. */
export function chordTimeoutMs(): number {
  return 500
}

/** The state of a half typed chord: the keys so far and when the last one arrived. */
export interface VimPending {
  keys: string
  at: number
}

export interface VimStep {
  /** The binding that fired, or null when the key started a chord, was dropped or matched nothing. */
  binding: VimBinding | null
  /** What to carry to the next key press. */
  pending: VimPending | null
  /** True when the key belongs to the layer, so the host stops it reaching the page. */
  consumed: boolean
}

/**
 * One key press through the layer. A single key that is also the start of a longer binding (g in
 * gg, d in dd) waits `chordTimeoutMs` for the second key; a second key that does not finish the
 * chord drops it and is read again on its own. Pure over the bindings and the clock it is given.
 */
export function stepVim(
  pending: VimPending | null,
  key: string,
  now: number,
  bindings: readonly VimBinding[],
): VimStep {
  const live = pending !== null && now - pending.at <= chordTimeoutMs() ? pending.keys : ''
  const typed = live + key
  const exact = bindings.find((b) => b.keys === typed)
  const longer = bindings.some((b) => b.keys.length > typed.length && b.keys.startsWith(typed))
  if (exact && !longer) return { binding: exact, pending: null, consumed: true }
  if (longer) return { binding: null, pending: { keys: typed, at: now }, consumed: true }
  if (live !== '') return stepVim(null, key, now, bindings)
  return { binding: null, pending: null, consumed: false }
}
