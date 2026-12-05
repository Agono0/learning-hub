/**
 * Seats and acting for someone else (spec 11.39, PRM-435).
 *
 * No seat is shared. A second device signing in is a signal for the owner, not a block. The rules
 * this module holds:
 *
 * - One account per person. An invite to a shared seat is refused at invite time (rule 3).
 * - A two-device signal produces a notice to the owner and never locks anyone out (rules 1 and 2).
 */

export type InviteSeatError = 'shared_seat' | 'one_account_per_person'

export function checkInviteSeat(input: {
  readonly inviteeAccountCount: number
  readonly seatIsShared: boolean
}): { ok: true } | { ok: false; error: InviteSeatError } {
  if (input.seatIsShared) return { ok: false, error: 'shared_seat' }
  if (input.inviteeAccountCount > 1) return { ok: false, error: 'one_account_per_person' }
  return { ok: true }
}

/** A second device for one seat produces an owner notice and nothing else (PRM-435 rule 2). */
export function twoDeviceSignal(activeDevices: number): { action: 'notify_owner' } | { action: 'none' } {
  return activeDevices >= 2 ? { action: 'notify_owner' } : { action: 'none' }
}

/** The copy for the invite-time rule, in both languages. */
export const ONE_ACCOUNT_COPY = {
  en: 'One account per person. Each person joins with their own account.',
  ar: 'حساب واحد لكل شخص. ينضم كل شخص بحسابه الخاص.',
} as const
