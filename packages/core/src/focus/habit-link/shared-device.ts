/**
 * Habits that share a device (spec 08 file 33, AMB-404). Per account, hidden
 * until sign in, and never a peek at someone else's habits.
 */

export interface HabitAttachmentScope {
  accountId: string | null
  visible: boolean
}

/** Rule 1: attachments belong to an account, and a signed out device shows none. */
export function attachmentsFor(accountId: string | null): HabitAttachmentScope {
  return { accountId, visible: accountId !== null }
}

/** Rule 2 and rule 5: on a shared device nothing shows until sign in, and then defaults only. */
export function startScreenSettings(input: { sharedDevice: boolean; signedIn: boolean }): {
  attachments: boolean
  defaultsOnly: boolean
} {
  if (input.sharedDevice && !input.signedIn) return { attachments: false, defaultsOnly: true }
  return { attachments: input.signedIn, defaultsOnly: !input.signedIn }
}

/** Rule 3 and rule 6: no names and no counts from another account. */
export function foreignHabitNamesVisible(): false {
  return false
}

export function habitCountVisible(): false {
  return false
}

/** Rule 4: signing out clears the local attachment cache on a shared device. */
export function signOut(input: { sharedDevice: boolean }): { cleared: boolean } {
  return { cleared: input.sharedDevice }
}

/** Rule 7: the shared device start screen reads no habit store. */
export function startScreenReadsHabitStore(input: {
  sharedDevice: boolean
  signedIn: boolean
}): boolean {
  return !(input.sharedDevice && !input.signedIn)
}
