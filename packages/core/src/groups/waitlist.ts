/**
 * Group membership limit and waiting list (spec SOC-1607). Pure: the caller passes the member
 * count and the list, and gets back a decision. A position is the count of people ahead.
 */

/** Proposal in SOC-1607: an offered place is held for 48 hours. */
export const OFFER_WINDOW_MS = 48 * 3_600_000

export interface WaitEntry {
  userId: string
  joinedAt: number
  /** When a freed place was offered, or null while still waiting. */
  offeredAt: number | null
}

export type JoinDecision =
  | { result: 'joined' }
  | { result: 'waiting'; position: number }
  | { result: 'already_waiting'; position: number }

/** `limit` is null for a group with no limit. */
export function decideJoin(
  limit: number | null,
  memberCount: number,
  waitlist: WaitEntry[],
  userId: string,
): JoinDecision {
  const queue = waitlist.slice().sort((a, b) => a.joinedAt - b.joinedAt)
  const at = queue.findIndex((w) => w.userId === userId)
  if (at >= 0) return { result: 'already_waiting', position: at }
  if (limit === null || (memberCount < limit && queue.length === 0)) return { result: 'joined' }
  return { result: 'waiting', position: queue.length }
}

export function positionOf(waitlist: WaitEntry[], userId: string): number | null {
  const queue = waitlist.slice().sort((a, b) => a.joinedAt - b.joinedAt)
  const at = queue.findIndex((w) => w.userId === userId)
  return at < 0 ? null : at
}

/** Offers each free place to the next people in order, skipping anyone already offered. */
export function offerFreedPlaces(
  limit: number | null,
  memberCount: number,
  waitlist: WaitEntry[],
  now: number,
): { offered: string[]; waitlist: WaitEntry[] } {
  if (limit === null) return { offered: [], waitlist }
  const queue = waitlist.slice().sort((a, b) => a.joinedAt - b.joinedAt)
  const outstanding = queue.filter((w) => w.offeredAt !== null).length
  let free = Math.max(0, limit - memberCount - outstanding)
  const offered: string[] = []
  const next = queue.map((w) => {
    if (w.offeredAt === null && free > 0) {
      free -= 1
      offered.push(w.userId)
      return { ...w, offeredAt: now }
    }
    return w
  })
  return { offered, waitlist: next }
}

/** Offers not taken inside the window are released; the person leaves the list. */
export function releaseExpiredOffers(
  waitlist: WaitEntry[],
  now: number,
): { released: string[]; waitlist: WaitEntry[] } {
  const released = waitlist
    .filter((w) => w.offeredAt !== null && now - w.offeredAt >= OFFER_WINDOW_MS)
    .map((w) => w.userId)
  return { released, waitlist: waitlist.filter((w) => !released.includes(w.userId)) }
}

export function leaveWaitlist(waitlist: WaitEntry[], userId: string): WaitEntry[] {
  return waitlist.filter((w) => w.userId !== userId)
}

/** Raising the limit admits people from the list in order; the leader is told how many. */
export function admitOnLimitRaise(
  newLimit: number | null,
  memberCount: number,
  waitlist: WaitEntry[],
): { admitted: string[]; waitlist: WaitEntry[] } {
  const queue = waitlist.slice().sort((a, b) => a.joinedAt - b.joinedAt)
  const room = newLimit === null ? queue.length : Math.max(0, newLimit - memberCount)
  const admitted = queue.slice(0, room).map((w) => w.userId)
  return { admitted, waitlist: queue.slice(room) }
}
