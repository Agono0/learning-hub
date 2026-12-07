/**
 * The priming-session repository (migration 754): the write the studio's completion handler makes,
 * the read that makes a session visible afterwards, and the sync identity that keeps one session
 * from being counted twice when it arrives from another device.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  getPrimingSessions,
  initDb,
  listPrimingSessions,
  primingSessions,
  recordPrimingSession,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { computeRecordNaturalKey } from '../src/sync'

let testDb: LearningHubDB

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-priming-'))
  testDb = await initDb({ path: join(tmp, 'priming.db') })
  setDb(testDb)
})

beforeEach(() => {
  testDb.delete(primingSessions).run()
})

afterAll(() => {
  try {
    ;(testDb as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

const session = (over: Partial<Parameters<typeof recordPrimingSession>[0]> = {}) => ({
  protocol: 'resonance_0_1hz' as const,
  plannedSeconds: 120,
  practicedSeconds: 120,
  completedCycles: 12,
  taps: 2,
  startedAt: '2026-12-07T09:00:00.000Z',
  endedAt: '2026-12-07T09:02:00.000Z',
  source: 'physiology' as const,
  ...over,
})

describe('recordPrimingSession', () => {
  it('stores what the pacer vouched for, with the reader’s own calendar day', () => {
    // UTC+2: a 23:30 UTC session belongs to the next local day, and that is the day the row keeps.
    const row = recordPrimingSession(
      session({
        startedAt: '2026-12-07T23:30:00.000Z',
        endedAt: '2026-12-07T23:32:00.000Z',
        tzOffset: -120,
      }),
    )
    expect(row.id.startsWith('prs_')).toBe(true)
    expect(row.localDate).toBe('2026-12-08')
    expect(row).toMatchObject({
      protocol: 'resonance_0_1hz',
      plannedSeconds: 120,
      practicedSeconds: 120,
      completedCycles: 12,
      taps: 2,
      source: 'physiology',
    })
  })

  it('records the surface the session was started from', () => {
    const row = recordPrimingSession(session({ source: 'review' }))
    expect(row.source).toBe('review')
  })
})

describe('listPrimingSessions and getPrimingSessions', () => {
  it('returns the newest session first and summarises the rows it returned', () => {
    recordPrimingSession(
      session({ endedAt: '2026-12-06T09:02:00.000Z', startedAt: '2026-12-06T09:00:00.000Z' }),
    )
    recordPrimingSession(
      session({
        protocol: 'box_focus',
        completedCycles: 6,
        practicedSeconds: 96,
        plannedSeconds: 96,
        startedAt: '2026-12-07T09:00:00.000Z',
        endedAt: '2026-12-07T09:01:36.000Z',
      }),
    )

    const rows = listPrimingSessions({ limit: 10 })
    expect(rows.map((r) => r.protocol)).toEqual(['box_focus', 'resonance_0_1hz'])

    const read = getPrimingSessions({ limit: 10, today: '2026-12-07' })
    expect(read.summary).toMatchObject({
      sessions: 2,
      pacedSeconds: 216,
      pacedMinutes: 4,
      cycles: 18,
      todayCount: 1,
    })
    expect(read.summary.lastProtocol).toBe('box_focus')
  })

  it('clamps the limit rather than trusting it', () => {
    for (let i = 0; i < 3; i += 1) {
      recordPrimingSession(
        session({
          startedAt: `2026-12-0${i + 1}T09:00:00.000Z`,
          endedAt: `2026-12-0${i + 1}T09:02:00.000Z`,
        }),
      )
    }
    expect(listPrimingSessions({ limit: 1 })).toHaveLength(1)
    expect(listPrimingSessions({ limit: 10_000 }).length).toBe(3)
  })

  it('reads an empty history as an empty list, not as an error', () => {
    const read = getPrimingSessions({ today: '2026-12-07' })
    expect(read.sessions).toEqual([])
    expect(read.summary.sessions).toBe(0)
    expect(read.summary.lastEndedAt).toBeNull()
  })
})

describe('sync identity', () => {
  it('keys a session by its start instant and protocol, so a synced copy merges instead of doubling', () => {
    expect(
      computeRecordNaturalKey('priming_sessions', {
        started_at: '2026-12-07T09:00:00.000Z',
        protocol: 'resonance_0_1hz',
      }),
    ).toBe('started:2026-12-07T09:00:00.000Z:proto:resonance_0_1hz')
  })

  it('is not device-local, so the sessions travel between devices', async () => {
    const { SKIP_TABLES } = await import('../src/sync')
    expect(SKIP_TABLES.has('priming_sessions')).toBe(false)
  })
})
