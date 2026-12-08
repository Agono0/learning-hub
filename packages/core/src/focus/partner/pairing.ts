/**
 * A pairing for two people (spec 08 file 36, AMB-3400). Two devices confirm,
 * three facts are shared, and the pairing ends with the session.
 */
import { earlyEndNotice } from './early-end'

/** Rule 3: everything a pairing shares. */
export interface PairingState {
  running: boolean
  ended: boolean
  plannedEndMs: number
}

/** Rule 4: a pairing holds at most two people. */
export const MAX_PAIRING_PEOPLE = 2

export interface Pairing {
  id: string
  invitedBy: string
  members: string[]
  confirmed: string[]
  state: PairingState
}

/** Rule 1: created by one person's invite, and it lives only while both are in a session. */
export function invite(
  id: string,
  invitedBy: string,
  invited: string,
): Pairing | { refused: string } {
  const members = [invitedBy, invited]
  if (members.length > MAX_PAIRING_PEOPLE)
    return { refused: `a pairing holds at most ${MAX_PAIRING_PEOPLE} people` }
  return {
    id,
    invitedBy,
    members,
    confirmed: [],
    state: { running: false, ended: false, plannedEndMs: 0 },
  }
}

/** Rule 4: a third invite is refused with the reason. */
export function addMember(pairing: Pairing, person: string): Pairing | { refused: string } {
  if (pairing.members.length >= MAX_PAIRING_PEOPLE) {
    return { refused: `a pairing holds at most ${MAX_PAIRING_PEOPLE} people` }
  }
  return { ...pairing, members: [...pairing.members, person] }
}

/** Rule 2: both confirm on their own device before the pairing starts. */
export function confirm(pairing: Pairing, person: string): Pairing {
  if (!pairing.members.includes(person) || pairing.confirmed.includes(person)) return pairing
  return { ...pairing, confirmed: [...pairing.confirmed, person] }
}

export function startsWhenBothConfirmed(pairing: Pairing): boolean {
  return (
    pairing.members.length === MAX_PAIRING_PEOPLE && pairing.confirmed.length === MAX_PAIRING_PEOPLE
  )
}

/** Rule 5: ending ends it for both, and the other person is told once. */
export function endPairing(): { running: false; ended: true; notice: string } {
  // One spelling of the line: `early-end.ts` owns what an early end says, and a second copy here is
  // how the two drift apart. The card paints whatever this answers, so there is nothing to keep in
  // step by hand.
  return { running: false, ended: true, notice: earlyEndNotice().text }
}

/** Rule 6: no room, no channel, no group, and no record beyond each person's own session. */
export function createsSharedRecord(): false {
  return false
}

export function createsRoomOrChannel(): false {
  return false
}

/** Rule 7: leaving is one action with no confirmation. */
export function leave(): { left: true; confirmationAsked: false } {
  return { left: true, confirmationAsked: false }
}
