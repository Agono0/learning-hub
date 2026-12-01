/**
 * A pack that disappears from the marketplace (AMB-3803).
 *
 * Withdrawing a listing does not take files off a device. A withdrawn pack
 * stays installed and playable and says what its future is; the one exception
 * is a safety withdrawal, which disables the pack at the next app start
 * because leaving it playable would be the harm the withdrawal was about.
 */

export type WithdrawalState = 'available' | 'withdrawn' | 'withdrawn_safety'

export interface PackAvailability {
  packId: string
  state: WithdrawalState
  installed: boolean
}

export interface WithdrawalView {
  playable: boolean
  /** True when the pack will get no further versions. */
  updatesStopped: boolean
  /** True when removing it cannot be undone. */
  reinstallImpossible: boolean
  /** Removal needs one confirmation naming the loss. */
  confirmRemoval: boolean
  /** Shown once, in one line, when a safety withdrawal disabled the pack. */
  disabledReason: string | null
}

/**
 * What the app may do with a pack in each state. A safety withdrawal disables
 * the pack at the next start (rule 4); every other withdrawal keeps it playing
 * (rules 1 and 7).
 */
export function withdrawalView(
  pack: PackAvailability,
  appStartedSinceWithdrawal: boolean,
): WithdrawalView {
  if (pack.state === 'available' || !pack.installed) {
    return {
      playable: pack.installed,
      updatesStopped: false,
      reinstallImpossible: false,
      confirmRemoval: false,
      disabledReason: null,
    }
  }
  if (pack.state === 'withdrawn_safety') {
    return {
      playable: !appStartedSinceWithdrawal,
      updatesStopped: true,
      reinstallImpossible: true,
      confirmRemoval: true,
      disabledReason: appStartedSinceWithdrawal ? 'withdrawn_for_safety' : null,
    }
  }
  return {
    playable: true,
    updatesStopped: true,
    reinstallImpossible: true,
    confirmRemoval: true,
    disabledReason: null,
  }
}

/**
 * No pack leaves a device without the user acting, except a safety withdrawal
 * being disabled rather than removed (rule 6). This is the check a removal
 * path runs before it deletes anything.
 */
export function removalAllowed(pack: PackAvailability, userConfirmed: boolean): boolean {
  if (!pack.installed) return false
  return userConfirmed
}

/** A disabled pack's scenes fall back to the minimal scene (rule 5). */
export function fallbackForDisabledPack(view: WithdrawalView): 'minimal_scene' | null {
  return view.playable ? null : 'minimal_scene'
}
