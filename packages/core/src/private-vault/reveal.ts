/**
 * Revealing a vault value (ENC-096, ENC-098). A value is masked until the person asks for
 * it, one item at a time, and the reveal ends when the item closes, the vault locks or the
 * surface loses focus.
 *
 * The state is read at the moment of the call, never at render time, and a reveal that
 * finishes after a lock is dropped rather than shown: the cached value is gone by then.
 */
export type VaultLockState = 'none' | 'locked' | 'unlocked'

export type RevealEvent = 'close' | 'lock' | 'blur'

export interface RevealState {
  /** The item whose value is on screen, or null when everything is masked. */
  revealedItemId: string | null
}

/** A reveal is only served while the vault is unlocked. */
export function canReveal(state: VaultLockState): boolean {
  return state === 'unlocked'
}

/**
 * The next reveal state for one event. Selecting another item masks the previous one, so
 * two values are never on screen together.
 */
export function nextRevealState(
  current: RevealState,
  event: { type: 'select'; itemId: string } | { type: RevealEvent },
): RevealState {
  if (event.type === 'select') return { revealedItemId: event.itemId }
  return { revealedItemId: null }
}

/**
 * Whether a reveal that started while unlocked may still be shown. A lock between the call
 * and the result drops it.
 */
export function revealOutcome(input: {
  stateAtCall: VaultLockState
  unlockedAtFinish: boolean
}): 'serve' | 'refuse' {
  return canReveal(input.stateAtCall) && input.unlockedAtFinish ? 'serve' : 'refuse'
}

/** A refused reveal is the same sentence as any locked surface (ENC-098 rule 3). */
export const REVEAL_REFUSED_KEY = 'privatevault.error.locked'
