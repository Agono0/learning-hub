/**
 * Peer health (spec 26 LSYN-037, DISC-034).
 *
 * A pair that fails every exchange must not look like one that has simply been idle. The report
 * ranks the pairs that need a person first, counts failures back from the newest attempt, and calls
 * a pair stale only after the quiet window.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { recordPairing, revokeTrustedPeer } from '../src/repos/trusted-peers'
import { recordSyncSession } from '../src/repos/sync-sessions'
import {
  peerHealthReport,
  peersNeedingAttention,
  PEER_STALE_AFTER_MS,
} from '../src/repos/peer-health'

const DAY = 24 * 60 * 60 * 1000
const NOW = 1_800_000_000_000

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-peer-health-')), 'h.db') })
})

function pair(pairId: string, pairedAt = NOW - 30 * DAY) {
  recordPairing(
    { pairId, deviceId: `device-${pairId}`, displayName: pairId, keyRef: 'k', pairedAt },
    { db },
  )
}

function session(
  id: string,
  peerId: string,
  state: 'done' | 'failed',
  endedAt: number,
  code?: string,
) {
  recordSyncSession(
    {
      id,
      peerId,
      transport: 'lan',
      role: 'host',
      state,
      startedAt: endedAt - 1_000,
      endedAt,
      lastErrorCode: code ?? null,
    },
    { db },
  )
}

describe('peerHealthReport', () => {
  it('calls a pair that never synced "never"', () => {
    pair('never')
    const health = peerHealthReport({ db, now: NOW }).find((peer) => peer.pairId === 'never')
    expect(health).toMatchObject({
      attention: 'never',
      lastSuccessAt: null,
      consecutiveFailures: 0,
    })
  })

  it('counts failures back from the newest attempt and stops at a success', () => {
    pair('failing')
    session('f1', 'failing', 'done', NOW - 5 * DAY)
    session('f2', 'failing', 'failed', NOW - 3 * DAY, 'lan-timeout')
    session('f3', 'failing', 'failed', NOW - 1 * DAY, 'protocol-mismatch')

    const health = peerHealthReport({ db, now: NOW }).find((peer) => peer.pairId === 'failing')!
    expect(health.consecutiveFailures).toBe(2)
    expect(health.lastSuccessAt).toBe(NOW - 5 * DAY)
    expect(health.lastAttemptAt).toBe(NOW - 1 * DAY)
    expect(health.lastErrorCode).toBe('protocol-mismatch')
    expect(health.attention).toBe('failing')
  })

  it('calls a quiet pair stale only after the window', () => {
    pair('quiet')
    session('q1', 'quiet', 'done', NOW - PEER_STALE_AFTER_MS - DAY)

    const stale = peerHealthReport({ db, now: NOW }).find((peer) => peer.pairId === 'quiet')!
    expect(stale).toMatchObject({ attention: 'stale', stale: true, consecutiveFailures: 0 })

    const recent = peerHealthReport({ db, now: NOW - PEER_STALE_AFTER_MS }).find(
      (peer) => peer.pairId === 'quiet',
    )!
    expect(recent.attention).toBe('none')
  })

  it('ranks failing first and leaves healthy pairs out of the attention list', () => {
    pair('healthy')
    session('ok1', 'healthy', 'done', NOW - DAY)

    const all = peerHealthReport({ db, now: NOW })
    expect(all[0].attention).toBe('failing')
    const needing = peersNeedingAttention({ db, now: NOW }).map((peer) => peer.pairId)
    expect(needing).not.toContain('healthy')
    expect(needing).toContain('failing')
  })

  it('leaves revoked pairs out unless asked for them', () => {
    pair('gone')
    revokeTrustedPeer('gone', { db, at: NOW })

    expect(peerHealthReport({ db, now: NOW }).map((peer) => peer.pairId)).not.toContain('gone')
    expect(
      peerHealthReport({ db, now: NOW, includeRevoked: true }).map((peer) => peer.pairId),
    ).toContain('gone')
  })
})
