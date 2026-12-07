/**
 * The region a session runs in (PRM-352). The rules live in `@learning-hub/core/auth`; this file
 * stores the label, raises a check when the region changes, records the answer and drops old rows.
 *
 * As built: nothing reports a request's region yet, so `noteSessionRegion` is what a middleware
 * calls once a request arrives with a session id. The rows and the checks are real today, which is
 * what lets the screen show an open check.
 */
import { and, desc, eq, lt } from 'drizzle-orm'
import {
  REGION_KEEP_DAYS,
  challengeOutcome,
  challengeState,
  coarseRegion,
  regionVerdict,
  type KnownRegion,
  type RegionChallenge,
  type RegionReason,
  type RegionVerdict,
} from '@learning-hub/core/auth/index'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { getSession, revokeSession } from './auth-sessions'
import { sessionRegionChallenges, sessionRegions } from '../schema'

const DAY_MS = 86_400_000

function newId(): string {
  return crypto.randomUUID()
}

function toChallenge(row: {
  id: string
  sessionId: string
  reason: string
  fromRegion: string | null
  toRegion: string
  state: string
  createdAt: string
  resolvedAt: string | null
}): RegionChallenge {
  return {
    id: row.id,
    sessionId: row.sessionId,
    reason: row.reason as RegionReason,
    fromRegion: row.fromRegion,
    toRegion: row.toRegion,
    state: row.state as RegionChallenge['state'],
    createdAt: row.createdAt,
    resolvedAt: row.resolvedAt,
  }
}

/** The region this session last ran in, or null when it never reported one. */
export function getSessionRegion(
  sessionId: string,
  opts: { db?: LearningHubDB } = {},
): KnownRegion | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(sessionRegions)
    .where(eq(sessionRegions.sessionId, sessionId))
    .all()[0]
  if (!row) return null
  return {
    region: row.region,
    lat: row.lat,
    lon: row.lon,
    seenAt: row.seenAt,
    confirmedAt: row.confirmedAt,
  }
}

/**
 * Report where a request came from and get the verdict (PRM-352 rules 1 to 3). A change raises one
 * check and keeps the previous label until the person answers, so a check cannot be dodged by
 * asking again from the new place.
 */
export function noteSessionRegion(
  input: {
    sessionId: string
    city?: string | null
    region?: string | null
    country: string
    lat: number
    lon: number
  },
  opts: { db?: LearningHubDB; now?: string } = {},
): { verdict: RegionVerdict; challenge: RegionChallenge | null } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  if (!input.sessionId) throw new ValidationError('sessionId is required')
  const label = coarseRegion(input)
  if (!label) throw new ValidationError('a country or a city is required')
  const last = getSessionRegion(input.sessionId, { db })
  const verdict = regionVerdict({
    last,
    next: { region: label, lat: input.lat, lon: input.lon, seenAt: now },
    nowMs: Date.parse(now),
  })
  if (!verdict.challenge) {
    db.insert(sessionRegions)
      .values({
        sessionId: input.sessionId,
        region: label,
        lat: input.lat,
        lon: input.lon,
        seenAt: now,
        confirmedAt: last?.confirmedAt ?? null,
      })
      .onConflictDoUpdate({
        target: sessionRegions.sessionId,
        set: { region: label, lat: input.lat, lon: input.lon, seenAt: now },
      })
      .run()
    return { verdict, challenge: null }
  }
  // One open check at a time: a newer change replaces the question an older one was asking, so the
  // screen never shows two answers for the same session.
  db.update(sessionRegionChallenges)
    .set({ state: 'expired', resolvedAt: now })
    .where(
      and(
        eq(sessionRegionChallenges.sessionId, input.sessionId),
        eq(sessionRegionChallenges.state, 'pending'),
      ),
    )
    .run()
  const challenge: RegionChallenge = {
    id: newId(),
    sessionId: input.sessionId,
    reason: verdict.reason!,
    fromRegion: last?.region ?? null,
    toRegion: label,
    state: 'pending',
    createdAt: now,
    resolvedAt: null,
  }
  db.insert(sessionRegionChallenges).values(challenge).run()
  return { verdict, challenge }
}

/** Every check this session raised, newest first, with an unanswered one already expired. */
export function listRegionChallenges(
  sessionId: string,
  opts: { db?: LearningHubDB; now?: string } = {},
): RegionChallenge[] {
  const db = opts.db ?? getDb()
  const nowMs = Date.parse(opts.now ?? new Date().toISOString())
  return db
    .select()
    .from(sessionRegionChallenges)
    .where(eq(sessionRegionChallenges.sessionId, sessionId))
    .orderBy(desc(sessionRegionChallenges.createdAt))
    .all()
    .map((row) => {
      const challenge = toChallenge(row)
      const state = challengeState(challenge, nowMs)
      return state === challenge.state ? challenge : { ...challenge, state }
    })
}

/**
 * One check by id, or null when no row has it.
 *
 * The answer route is handed a challenge id and nothing else, and the id is a claim like any other:
 * the caller answers it only when the session it belongs to is the caller's own, so the route has to
 * learn that session from the row first.
 */
export function getRegionChallenge(
  challengeId: string,
  opts: { db?: LearningHubDB } = {},
): RegionChallenge | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(sessionRegionChallenges)
    .where(eq(sessionRegionChallenges.id, challengeId))
    .all()[0]
  return row ? toChallenge(row) : null
}

/**
 * Record the answer (PRM-352 rule 4). Confirming makes this region the confirmed one; refusing ends
 * the session and marks it suspicious. A check that was already answered is refused, so a late
 * answer cannot undo the other one.
 */
export function resolveRegionChallenge(
  input: { challengeId: string; outcome: 'confirmed' | 'failed' },
  opts: { db?: LearningHubDB; now?: string } = {},
): { challenge: RegionChallenge; sessionEnds: boolean; revokedReason: string | null } {
  const db = opts.db ?? getDb()
  const nowMs = Date.parse(opts.now ?? new Date().toISOString())
  const row = db
    .select()
    .from(sessionRegionChallenges)
    .where(eq(sessionRegionChallenges.id, input.challengeId))
    .all()[0]
  if (!row) throw new ValidationError('that check does not exist')
  const current = toChallenge(row)
  // A challenge left unanswered past its window is expired, not pending (#5040). The stored state
  // still reads `pending` because nothing writes `expired`, so the window is what decides: an
  // answer that arrives after it is refused rather than resolving a check the person can no longer
  // act on.
  if (challengeState(current, nowMs) === 'expired')
    throw new ValidationError('that check has expired')
  if (current.state !== 'pending') throw new ValidationError('that check was already answered')
  const result = challengeOutcome({ outcome: input.outcome, nowMs })
  db.update(sessionRegionChallenges)
    .set({ state: result.state, resolvedAt: result.resolvedAt })
    .where(eq(sessionRegionChallenges.id, input.challengeId))
    .run()
  if (result.state === 'confirmed') {
    db.update(sessionRegions)
      .set({ confirmedAt: result.resolvedAt })
      .where(eq(sessionRegions.sessionId, current.sessionId))
      .run()
  }
  // Rule 4 says a refused check ends the session, and the reply already said so. Saying it without
  // ending it is the defect this closes: the session kept working after the answer said it did not.
  // A check can outlive the session row it names (a region history is kept after a session is
  // pruned), so an absent row is nothing to end rather than a failure.
  if (result.sessionEnds) {
    const session = getSession(current.sessionId, { db })
    if (session) {
      revokeSession(
        {
          sessionId: current.sessionId,
          actorId: session.actorId,
          reason: result.revokedReason ?? 'suspicious',
        },
        { db, now: opts.now },
      )
    }
  }
  return {
    challenge: { ...current, state: result.state, resolvedAt: result.resolvedAt },
    sessionEnds: result.sessionEnds,
    revokedReason: result.revokedReason,
  }
}

/** Rule 5: drop the labels older than the keep window and report what went. */
export function dropOldRegions(opts: { db?: LearningHubDB; now?: string } = {}): string[] {
  const db = opts.db ?? getDb()
  const nowMs = Date.parse(opts.now ?? new Date().toISOString())
  const cutoff = new Date(nowMs - REGION_KEEP_DAYS * DAY_MS).toISOString()
  const old = db.select().from(sessionRegions).where(lt(sessionRegions.seenAt, cutoff)).all()
  if (old.length === 0) return []
  db.delete(sessionRegions).where(lt(sessionRegions.seenAt, cutoff)).run()
  return old.map((row) => row.sessionId)
}

/** The open check for a session, when one is waiting for an answer. */
export function openRegionChallenge(
  sessionId: string,
  opts: { db?: LearningHubDB; now?: string } = {},
): RegionChallenge | null {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(sessionRegionChallenges)
    .where(
      and(
        eq(sessionRegionChallenges.sessionId, sessionId),
        eq(sessionRegionChallenges.state, 'pending'),
      ),
    )
    .orderBy(desc(sessionRegionChallenges.createdAt))
    .all()
  const nowMs = Date.parse(opts.now ?? new Date().toISOString())
  for (const row of rows) {
    const challenge = toChallenge(row)
    if (challengeState(challenge, nowMs) === 'pending') return challenge
  }
  return null
}
