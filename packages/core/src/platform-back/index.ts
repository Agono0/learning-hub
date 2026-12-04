/**
 * @file index.ts
 * @description Android back order and clipboard copy rules (spec 25, PLAT-008, PLAT-087).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The Android shell maps hardware and gesture back to one documented order, and the
 * web build keeps browser back behavior; both ask this module what a back press means before
 * anything is popped, closed or navigated.
 */

/** The topmost layer that a back press could close (PLAT-008 rule 1). */
export type BackLayer = 'dialog' | 'sheet' | 'menu' | 'none'

/** Where the user is in the tab: the tab root or a deeper screen. */
export type BackSurface = 'root' | 'inner'

export interface BackContext {
  layer: BackLayer
  /** A focus session is running; back never exits it (PLAT-008 rule 2). */
  focusSession: boolean
  /** Pairing or a sync session is running; back cancels with a confirm (rule 3). */
  pairingOrSync: boolean
  /** A form holds unsaved changes; back offers discard or keep editing (rule 4). */
  unsavedChanges: boolean
  /** In-tab history entries above the tab root. */
  historyDepth: number
  surface: BackSurface
}

export type BackAction =
  | 'dismiss-layer'
  | 'focus-gate'
  | 'cancel-confirm'
  | 'discard-prompt'
  | 'history-back'
  | 'app-back'
  | 'exit-confirm'

/**
 * The documented order (PLAT-008 rule 1): close the topmost layer, then a protected flow's gate or
 * confirm, then in-tab history, then app-level back, then the exit confirm on the root screen.
 *
 * The protected flows come before history on purpose: rule 2 and rule 3 say back must not slip out
 * of a focus session or a pairing by walking history first.
 */
export function backAction(context: BackContext): BackAction {
  if (context.layer !== 'none') return 'dismiss-layer'
  if (context.focusSession) return 'focus-gate'
  if (context.pairingOrSync) return 'cancel-confirm'
  if (context.unsavedChanges) return 'discard-prompt'
  if (context.historyDepth > 0) return 'history-back'
  if (context.surface === 'inner') return 'app-back'
  return 'exit-confirm'
}

/** Whether the action asks the user before anything is lost (PLAT-008 rules 3 and 4). */
export function backNeedsConfirm(action: BackAction): boolean {
  return action === 'cancel-confirm' || action === 'discard-prompt' || action === 'exit-confirm'
}

/** Copy payload for one clipboard write (PLAT-087 rule 1). */
export type CopyPayload = 'plain' | 'rich'

export interface CopyCapabilities {
  asyncClipboard: boolean
  /** A rich write is only offered when the target accepts HTML (PLAT-087 rule 1). */
  richClipboard: boolean
  webShare: boolean
}

export interface CopyPlan {
  payload: CopyPayload
  /** Where the text goes when the async Clipboard API is missing (rule 1 fallback). */
  fallback: 'selection-prompt' | 'manual-paste' | null
  /** Secrets clear on a timer where the platform allows it (rule 1). */
  clearAfterMs: number | null
}

/** Secret material clears itself after this long (PLAT-087 rule 1, proposal default 60s). */
export const SECRET_CLEAR_MS = 60_000

export function planClipboardWrite(
  kind: 'ordinary' | 'pairing-code' | 'recovery-code',
  capabilities: CopyCapabilities,
): CopyPlan {
  const secret = kind !== 'ordinary'
  return {
    payload: capabilities.richClipboard && !secret ? 'rich' : 'plain',
    fallback: capabilities.asyncClipboard ? null : 'selection-prompt',
    clearAfterMs: secret && capabilities.asyncClipboard ? SECRET_CLEAR_MS : null,
  }
}

export type SharePlan = { strategy: 'share-sheet' } | { strategy: 'copy' } | { strategy: 'none' }

/** Web Share where present, copy otherwise, and never a dead end (PLAT-087 rule 3). */
export function planShare(capabilities: CopyCapabilities): SharePlan {
  if (capabilities.webShare) return { strategy: 'share-sheet' }
  if (capabilities.asyncClipboard) return { strategy: 'copy' }
  return { strategy: 'none' }
}
