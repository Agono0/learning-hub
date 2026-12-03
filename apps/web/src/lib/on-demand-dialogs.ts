/**
 * Opening the two on-demand dialogs without downloading them.
 *
 * The command palette (⌘K) and the quick switcher (⌘O) are each a heavy client module — cmdk plus a
 * search UI — and both used to be mounted by the shell, which put them on every route. They are
 * dialogs: nobody sees one until they ask for it, so nothing about the first paint needs them
 * (spec 16.40, SPD-003 rule 2).
 *
 * Two things have to survive the move, and both are why this module exists rather than a bare event:
 *
 * 1. **A request that arrives before the dialog is mounted must still open it.** The shell's buttons
 *    and the hotkey hook dispatch an event; the host mounts the dialog when it hears one. The dialog's
 *    own listener only exists after its chunk has loaded, so the request is also recorded in a flag the
 *    dialog consumes on mount. An event alone would be dropped in that gap, and the button would look
 *    broken on a cold load.
 * 2. **The event names live in one place.** `OPEN_SWITCHER_EVENT` is the command bus's own constant and
 *    is re-exported here rather than copied, so a rename cannot leave a dispatcher talking to nothing.
 */
import { OPEN_SWITCHER_EVENT } from './command-bus'

export { OPEN_SWITCHER_EVENT }

/** Window event the shell dispatches to ask for the command palette. */
export const OPEN_PALETTE_EVENT = 'lh:open-command-palette'

let palettePending = false
let switcherPending = false

/** Ask for the command palette. Safe before the palette has loaded: the flag covers that gap. */
export function requestPalette(): void {
  palettePending = true
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(OPEN_PALETTE_EVENT))
}

/** Read and clear the pending palette request. Called by the palette once, when it mounts. */
export function consumePaletteRequest(): boolean {
  const pending = palettePending
  palettePending = false
  return pending
}

/** Ask for the quick switcher. Same contract as `requestPalette`. */
export function requestSwitcher(): void {
  switcherPending = true
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(OPEN_SWITCHER_EVENT))
}

/** Read and clear the pending switcher request. Called by the switcher once, when it mounts. */
export function consumeSwitcherRequest(): boolean {
  const pending = switcherPending
  switcherPending = false
  return pending
}

/** The name the shell's buttons already use. */
export const openCommandPalette = requestPalette
