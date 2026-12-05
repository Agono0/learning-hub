import { describe, expect, it } from 'vitest'
import {
  SESSION_MAX_AGE_MS,
  SessionRegistry,
  SessionStateError,
  SyncSession,
  type LocalSyncSessionEvent,
  type SyncSessionRecord,
} from '../src/local-sync/session'

function makeRecorder() {
  const records: SyncSessionRecord[] = []
  return { records, recorder: { record: (entry: SyncSessionRecord) => records.push(entry) } }
}

function makeSession(overrides: { peerId?: string; now?: () => number } = {}) {
  const { records, recorder } = makeRecorder()
  const session = new SyncSession({
    id: 'sess-1',
    peerId: overrides.peerId ?? 'peer-1',
    transport: 'lan',
    role: 'host',
    recorder,
    now: overrides.now,
  })
  return { session, records }
}

const COUNTS = { inserted: 3, updated: 1, tombstoned: 2, cardsToReplay: 4 }

describe('state machine (LSYN-002 rule 1)', () => {
  it('walks the happy path and emits state_change in order', () => {
    const { session } = makeSession()
    const events: LocalSyncSessionEvent[] = []
    session.onEvent((e) => events.push(e))
    session.markConnected()
    session.beginExchange()
    session.beginMerge()
    session.complete(COUNTS)
    const states = events
      .filter((e) => e.type === 'state_change')
      .map((e) => (e as { state: string }).state)
    expect(states).toEqual(['connected', 'exchanging', 'merging', 'done'])
  })

  it('rejects illegal transitions', () => {
    const { session } = makeSession()
    expect(() => session.beginMerge()).toThrowError(SessionStateError)
    session.markConnected()
    expect(() => session.complete(COUNTS)).toThrowError(SessionStateError)
  })
})

describe('one record per session (LSYN-002 rule 2)', () => {
  it('records exactly once on success, with bytes and counts', () => {
    const { session, records } = makeSession()
    session.markConnected()
    session.beginExchange()
    session.addProgress({ bytesIn: 100, bytesOut: 40 })
    session.addProgress({ bytesIn: 5 })
    session.ackChunk(7)
    session.beginMerge()
    session.complete(COUNTS)
    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({
      id: 'sess-1',
      peerId: 'peer-1',
      state: 'done',
      bytesIn: 105,
      bytesOut: 40,
      lastAckedChunk: 7,
      lastError: null,
    })
    expect(records[0].endedAt).toBeGreaterThanOrEqual(records[0].startedAt)
  })

  it('records exactly once on failure, with the code and message', () => {
    const { session, records } = makeSession()
    session.fail('network', 'socket dropped')
    session.fail('busy')
    expect(records).toHaveLength(1)
    expect(records[0].state).toBe('failed')
    expect(records[0].lastError).toEqual({ code: 'network', message: 'socket dropped' })
  })

  it('records exactly once on cancel, immediately', () => {
    const { session, records } = makeSession()
    session.markConnected()
    session.beginExchange()
    session.cancel()
    expect(records).toHaveLength(1)
    expect(records[0].lastError?.code).toBe('cancelled')
    expect(session.cancelled).toBe(true)
    expect(() => session.addProgress({ bytesIn: 1 })).toThrowError(SessionStateError)
  })
})

describe('progress events', () => {
  it('emits cumulative progress during exchange only', () => {
    const { session } = makeSession()
    const progress: { bytesIn: number; bytesOut: number }[] = []
    session.onEvent((e) => {
      if (e.type === 'progress') progress.push({ bytesIn: e.bytesIn, bytesOut: e.bytesOut })
    })
    session.markConnected()
    expect(() => session.addProgress({ bytesIn: 1 })).toThrowError(SessionStateError)
    session.beginExchange()
    session.addProgress({ bytesIn: 10 })
    session.addProgress({ bytesOut: 4 })
    expect(progress).toEqual([
      { bytesIn: 10, bytesOut: 0 },
      { bytesIn: 10, bytesOut: 4 },
    ])
  })
})

describe('one active session per peer (LSYN-002 rules 4 and 6)', () => {
  it('refuses a duplicate with already_active and frees the slot at the terminal state', () => {
    const registry = new SessionRegistry()
    const first = makeSession()
    const dup = makeSession()
    expect(registry.tryStart(first.session)).toEqual({ ok: true })
    expect(registry.tryStart(dup.session)).toEqual({ ok: false, code: 'already_active' })
    expect(registry.activeFor('peer-1')).toBe(first.session)
    first.session.fail('busy')
    expect(registry.activeFor('peer-1')).toBeNull()
    const third = makeSession()
    expect(registry.tryStart(third.session)).toEqual({ ok: true })
  })
})

describe('abandonment after 24 hours stale (LSYN-004 rule 5)', () => {
  it('closes a stale session as failed(abandoned) and leaves a fresh one alone', () => {
    let now = 1_000_000
    const { session, records } = makeSession({ now: () => now })
    session.markConnected()
    now += SESSION_MAX_AGE_MS + 1
    expect(session.abandonIfStale()).toBe(true)
    expect(records).toHaveLength(1)
    expect(records[0].lastError?.code).toBe('abandoned')
    expect(session.abandonIfStale()).toBe(false)
  })

  it('sweepStale abandons only the stale sessions in a registry', () => {
    let now = 5_000_000
    const registry = new SessionRegistry()
    const stale = makeSession({ peerId: 'old', now: () => now })
    registry.tryStart(stale.session)
    now += SESSION_MAX_AGE_MS + 10
    const fresh = makeSession({ peerId: 'new', now: () => now })
    registry.tryStart(fresh.session)
    expect(registry.sweepStale(now)).toBe(1)
    expect(stale.records[0].lastError?.code).toBe('abandoned')
    expect(registry.activeFor('new')).toBe(fresh.session)
  })
})
