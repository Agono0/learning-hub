/**
 * Presence in a room (spec SOC-801). Presence is a live connection state, not a last seen time: it
 * is dropped within 60 seconds of the connection closing, it is never stored as history, and it is
 * never shown in a league, a guild list or a report. A hidden person sees others without being
 * listed, and a duel shows a dropped player as away rather than removing them mid-turn.
 */
export const PRESENCE_TTL_MS = 60_000
export const PRESENCE_LIST_CAP = 50

export interface PresenceEntry {
  alias: string
  /** Last time the connection was seen open. */
  lastSeenAt: number
  verified?: boolean
  hidden?: boolean
}

/** Present means the connection was open inside the window; nothing is stored past it. */
export function isPresent(entry: PresenceEntry, now: number): boolean {
  return now - entry.lastSeenAt < PRESENCE_TTL_MS
}

/**
 * What a viewer is shown: present people, minus anyone hidden unless the viewer is that person.
 * The list is capped and the rest is a count, so a busy room stays readable.
 */
export function visiblePresence(
  entries: PresenceEntry[],
  viewer: string,
  now: number,
): { listed: PresenceEntry[]; rest: number; count: number } {
  const present = entries.filter((e) => isPresent(e, now))
  const shown = present.filter((e) => !e.hidden || e.alias === viewer)
  const listed = shown.slice(0, PRESENCE_LIST_CAP)
  return { listed, rest: Math.max(0, shown.length - listed.length), count: shown.length }
}

/** A hidden person sees others while not being listed, and the setting says that trade. */
export function hiddenSeesOthers(hidden: boolean): boolean {
  return hidden
}

/** A dropped connection in a duel shows the player as away, so the duel does not end on it. */
export function duelStateOnDisconnect(entry: PresenceEntry, now: number): 'away' | 'present' {
  return isPresent(entry, now) ? 'present' : 'away'
}

/** Presence never appears in a league, a guild list or a teacher report. */
export function presenceAllowedIn(
  surface: 'room' | 'duel' | 'raid' | 'league' | 'report',
): boolean {
  return surface === 'room' || surface === 'duel' || surface === 'raid'
}

/** There is no last seen time on a profile and no history of when someone was online. */
export function storesPresenceHistory(): false {
  return false
}
