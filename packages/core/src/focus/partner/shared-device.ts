/**
 * Pairing and a shared device (spec 08 file 36, AMB-3406). Hidden until sign in,
 * no name on a shared display, and nothing left behind.
 */

/** Rule 1 and rule 4: nothing shows and nothing can start before sign in. */
export function pairingVisible(input: { sharedDevice: boolean; signedIn: boolean }): boolean {
  return input.signedIn
}

export function canStartOrAccept(input: { sharedDevice: boolean; signedIn: boolean }): boolean {
  return input.signedIn
}

/** Rule 2: never the other person's name on a shared display or in public space mode. */
export function showsOtherName(input: {
  sharedDisplay: boolean
  publicSpaceMode: boolean
}): boolean {
  return !(input.sharedDisplay || input.publicSpaceMode)
}

/** Rule 3: signing out ends a running pairing and leaves no shared state. */
export function signOut(input: { sharedDevice: boolean; pairingRunning: boolean }): {
  ended: boolean
  stateLeft: false
} {
  return { ended: input.sharedDevice && input.pairingRunning, stateLeft: false }
}

/** Rule 5: a panel on a shared device shows only the state. */
export function panelOnSharedDevice(state: 'running' | 'ended'): {
  state: 'running' | 'ended'
  name: null
} {
  return { state, name: null }
}

/** Rule 6: no invite arrives as a notification on a shared device. */
export function inviteNotificationOnSharedDevice(): false {
  return false
}

/** Rule 7: the shared device start screen reads no pairing state. */
export function startScreenReadsPairing(input: {
  sharedDevice: boolean
  signedIn: boolean
}): boolean {
  return !(input.sharedDevice && !input.signedIn)
}
