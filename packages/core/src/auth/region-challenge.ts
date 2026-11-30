/**
 * The region a session runs in, and the check a change raises (PRM-352).
 *
 * A session stores a coarse region it can be recognized by, never a full address (rule 1). A
 * request from a different region asks the person to confirm instead of ending the session
 * (rule 2), and so does a jump no aircraft could make (rule 3). A refused confirmation ends the
 * session and marks it suspicious (rule 4), and the region is kept 30 days and then dropped
 * (rule 5). This module is pure; the rows live in `session_regions` and
 * `session_region_challenges`.
 */

export interface GeoPoint {
  lat: number
  lon: number
}

export interface KnownRegion extends GeoPoint {
  /** The label a person reads: "Cairo, Egypt". Never a street or a building. */
  region: string
  seenAt: string
  /** When the person last confirmed this region, if they ever did. */
  confirmedAt?: string | null
}

export type RegionReason = 'new_region' | 'impossible_travel'

/** Rule 5: region data lives 30 days and then goes. */
export const REGION_KEEP_DAYS = 30
/** Rule 3: a jump inside this window that no aircraft could cover asks for a check. */
export const IMPOSSIBLE_TRAVEL_MINUTES = 30
/** A commercial cruise, rounded up, is the fastest a person can plausibly move. */
export const MAX_PLAUSIBLE_KMH = 900
/** How long a challenge waits for an answer before it is treated as unanswered. */
export const CHALLENGE_MINUTES = 15

const MINUTE_MS = 60_000
const DAY_MS = 86_400_000

/**
 * Rule 1: the label keeps the city and the country and drops everything finer. An empty city falls
 * back to the region name, and an empty country to the city alone.
 */
export function coarseRegion(input: {
  city?: string | null
  region?: string | null
  country?: string | null
}): string {
  const city = (input.city ?? '').trim()
  const region = (input.region ?? '').trim()
  const country = (input.country ?? '').trim()
  const head = city || region
  if (head && country) return `${head}, ${country}`
  return head || country
}

/** Distance in kilometres between two points on the earth's surface. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

export interface RegionVerdict {
  /** Whether the person is asked to confirm before the session continues. */
  challenge: boolean
  reason: RegionReason | null
  /** The label to store when nothing is challenged, or the label being challenged. */
  region: string
  /** How far the jump was, in kilometres, when there was a previous region. */
  km: number | null
  /** Minutes since the previous region was seen. */
  minutes: number | null
}

/**
 * What a request from `next` means (rules 2 and 3). The first region a session ever reports is not a
 * change, so it is stored without a question. A different region always asks; a jump that no
 * aircraft could cover asks with the stronger reason.
 */
export function regionVerdict(input: {
  last: KnownRegion | null
  next: KnownRegion
  nowMs: number
}): RegionVerdict {
  const { last, next, nowMs } = input
  if (!last) {
    return { challenge: false, reason: null, region: next.region, km: null, minutes: null }
  }
  if (last.region === next.region) {
    return { challenge: false, reason: null, region: next.region, km: 0, minutes: 0 }
  }
  const lastAt = Date.parse(last.seenAt)
  const minutes = Number.isFinite(lastAt)
    ? Math.max(0, Math.round((nowMs - lastAt) / MINUTE_MS))
    : null
  const km = Math.round(distanceKm(last, next))
  if (minutes !== null && minutes <= IMPOSSIBLE_TRAVEL_MINUTES) {
    const hours = minutes / 60
    const speed = hours > 0 ? km / hours : Number.POSITIVE_INFINITY
    if (speed > MAX_PLAUSIBLE_KMH) {
      return { challenge: true, reason: 'impossible_travel', region: next.region, km, minutes }
    }
  }
  return { challenge: true, reason: 'new_region', region: next.region, km, minutes }
}

export type ChallengeState = 'pending' | 'confirmed' | 'failed' | 'expired'

export interface RegionChallenge {
  id: string
  sessionId: string
  reason: RegionReason
  fromRegion: string | null
  toRegion: string
  state: ChallengeState
  createdAt: string
  resolvedAt: string | null
}

/** A challenge left unanswered for a quarter of an hour stops waiting (proposal value). */
export function challengeState(challenge: RegionChallenge, nowMs: number): ChallengeState {
  if (challenge.state !== 'pending') return challenge.state
  const created = Date.parse(challenge.createdAt)
  if (!Number.isFinite(created)) return 'pending'
  return nowMs - created >= CHALLENGE_MINUTES * MINUTE_MS ? 'expired' : 'pending'
}

/**
 * What an answer means (rule 4). Confirming keeps the session and makes this region the confirmed
 * one; refusing ends the session and marks it suspicious rather than leaving it half trusted.
 */
export function challengeOutcome(input: { outcome: 'confirmed' | 'failed'; nowMs: number }): {
  state: ChallengeState
  sessionEnds: boolean
  revokedReason: string | null
  resolvedAt: string
} {
  const resolvedAt = new Date(input.nowMs).toISOString()
  if (input.outcome === 'confirmed') {
    return { state: 'confirmed', sessionEnds: false, revokedReason: null, resolvedAt }
  }
  return { state: 'failed', sessionEnds: true, revokedReason: 'suspicious', resolvedAt }
}

/** Rule 5: the rows older than the keep window, so the caller can drop them. */
export function regionsToDrop(
  rows: readonly { sessionId: string; seenAt: string }[],
  nowMs: number,
): string[] {
  return rows
    .filter((row) => {
      const seen = Date.parse(row.seenAt)
      return Number.isFinite(seen) && nowMs - seen >= REGION_KEEP_DAYS * DAY_MS
    })
    .map((row) => row.sessionId)
}

/** The one region a session keeps after the window: the last confirmed one (rule 5). */
export function keptRegion(rows: readonly KnownRegion[]): KnownRegion | null {
  const confirmed = rows.filter((row) => row.confirmedAt)
  if (confirmed.length === 0) return null
  return confirmed.sort((a, b) => Date.parse(b.confirmedAt!) - Date.parse(a.confirmedAt!))[0]!
}
