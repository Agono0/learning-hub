/**
 * Session regions (PRM-352): the first region is stored quietly, a different one raises a check,
 * an impossible jump says so, a confirmed answer marks the region confirmed, a refused one ends the
 * session suspicious, and a second answer is refused. A fake clock throughout.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  dropOldRegions,
  getSession,
  getSessionRegion,
  initDb,
  listRegionChallenges,
  noteSessionRegion,
  openRegionChallenge,
  resolveRegionChallenge,
  startSession,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = '2026-06-30T12:00:00.000Z'
const MIN = 60_000
const DAY = 86_400_000
const at = (msAgo: number) => new Date(Date.parse(NOW) - msAgo).toISOString()

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-session-regions-')), 's.db') })
})

const cairo = { country: 'Egypt', city: 'Cairo', lat: 30.04, lon: 31.24 }
const london = { country: 'United Kingdom', city: 'London', lat: 51.51, lon: -0.13 }

describe('first sighting', () => {
  it('stores the coarse label without asking', () => {
    const result = noteSessionRegion({ sessionId: 's1', ...cairo }, { db, now: NOW })
    expect(result.verdict).toMatchObject({ challenge: false, region: 'Cairo, Egypt' })
    expect(result.challenge).toBeNull()
    expect(getSessionRegion('s1', { db })).toMatchObject({ region: 'Cairo, Egypt', lat: 30.04 })
  })

  it('never stores anything finer than the city', () => {
    noteSessionRegion(
      {
        sessionId: 's2',
        city: 'Cairo',
        region: 'Cairo Governorate',
        country: 'Egypt',
        lat: 30.04,
        lon: 31.24,
      },
      { db, now: NOW },
    )
    expect(getSessionRegion('s2', { db })!.region).toBe('Cairo, Egypt')
  })

  it('refuses a report with no place at all', () => {
    expect(() =>
      noteSessionRegion({ sessionId: 's3', country: '', lat: 0, lon: 0 }, { db, now: NOW }),
    ).toThrow()
  })
})

describe('a change', () => {
  it('raises a check and keeps the previous label', () => {
    const result = noteSessionRegion({ sessionId: 's1', ...london }, { db, now: at(-600 * MIN) })
    expect(result.verdict).toMatchObject({ challenge: true, reason: 'new_region' })
    expect(result.challenge).toMatchObject({
      sessionId: 's1',
      fromRegion: 'Cairo, Egypt',
      toRegion: 'London, United Kingdom',
      state: 'pending',
    })
    expect(getSessionRegion('s1', { db })!.region).toBe('Cairo, Egypt')
    expect(openRegionChallenge('s1', { db, now: at(-600 * MIN) })!.toRegion).toBe(
      'London, United Kingdom',
    )
  })

  it('names the impossible jump when no aircraft could cover it', () => {
    const result = noteSessionRegion({ sessionId: 's1', ...london }, { db, now: at(-1 * MIN) })
    expect(result.verdict.reason).toBe('impossible_travel')
    expect(result.verdict.km).toBeGreaterThan(3400)
  })

  it('raises nothing when the region is unchanged', () => {
    const result = noteSessionRegion({ sessionId: 's2', ...cairo }, { db, now: at(-2 * MIN) })
    expect(result.verdict.challenge).toBe(false)
    expect(listRegionChallenges('s2', { db, now: at(-2 * MIN) })).toHaveLength(0)
  })
})

describe('the answer', () => {
  it('marks the region confirmed and keeps the session', () => {
    const open = openRegionChallenge('s1', { db, now: at(-1 * MIN) })!
    const result = resolveRegionChallenge(
      { challengeId: open.id, outcome: 'confirmed' },
      { db, now: at(-1 * MIN) },
    )
    expect(result).toMatchObject({ sessionEnds: false, revokedReason: null })
    expect(result.challenge.state).toBe('confirmed')
    expect(getSessionRegion('s1', { db })!.confirmedAt).toBe(at(-1 * MIN))
    expect(openRegionChallenge('s1', { db, now: at(-1 * MIN) })).toBeNull()
  })

  it('ends the session when the answer is that it was not them', () => {
    const raised = noteSessionRegion(
      { sessionId: 's4', ...cairo },
      { db, now: at(-30 * MIN) },
    ).challenge
    const open =
      raised ??
      noteSessionRegion({ sessionId: 's4', ...london }, { db, now: at(-20 * MIN) }).challenge!
    const result = resolveRegionChallenge(
      { challengeId: open.id, outcome: 'failed' },
      { db, now: at(-20 * MIN) },
    )
    expect(result).toMatchObject({ sessionEnds: true, revokedReason: 'suspicious' })
    expect(result.challenge.state).toBe('failed')
  })

  it('ends the session row itself, not only the sentence in the reply', () => {
    startSession(
      { id: 's-revoke', actorId: 'actor-revoke', kind: 'browser', deviceLabel: 'probe' },
      { db, now: at(-40 * MIN) },
    )
    noteSessionRegion({ sessionId: 's-revoke', ...cairo }, { db, now: at(-30 * MIN) })
    const raised = noteSessionRegion(
      { sessionId: 's-revoke', ...london },
      { db, now: at(-20 * MIN) },
    ).challenge!
    const result = resolveRegionChallenge(
      { challengeId: raised.id, outcome: 'failed' },
      { db, now: at(-20 * MIN) },
    )
    expect(result).toMatchObject({ sessionEnds: true, revokedReason: 'suspicious' })
    // The reply said the session ended. This is the row it said it about.
    expect(getSession('s-revoke', { db })).toMatchObject({
      revokedAt: at(-20 * MIN),
      revokedReason: 'suspicious',
    })
  })

  it('refuses a second answer', () => {
    const challenges = listRegionChallenges('s1', { db, now: at(-1 * MIN) })
    const answered = challenges.find((c) => c.state === 'confirmed')!
    expect(() =>
      resolveRegionChallenge(
        { challengeId: answered.id, outcome: 'failed' },
        { db, now: at(-1 * MIN) },
      ),
    ).toThrow()
  })

  it('refuses an answer for a check that does not exist', () => {
    expect(() =>
      resolveRegionChallenge({ challengeId: 'nope', outcome: 'confirmed' }, { db }),
    ).toThrow()
  })
})

describe('the keep window', () => {
  it('drops a label older than thirty days and keeps the recent one', () => {
    noteSessionRegion({ sessionId: 'old', ...cairo }, { db, now: at(31 * DAY) })
    noteSessionRegion({ sessionId: 'fresh', ...cairo }, { db, now: at(2 * DAY) })
    const dropped = dropOldRegions({ db, now: NOW })
    expect(dropped).toContain('old')
    expect(dropped).not.toContain('fresh')
    expect(getSessionRegion('old', { db })).toBeNull()
    expect(getSessionRegion('fresh', { db })).not.toBeNull()
  })
})
