/** Spec 26 LSYN-031 rule 3: tombstones purge only after every trusted peer acked, or the window. */
import { describe, expect, it } from 'vitest'
import {
  TOMBSTONE_RETENTION_DAYS,
  TOMBSTONE_RETENTION_MS,
  tombstoneExpiresAt,
  tombstoneRetention,
} from '../src/local-sync/tombstone-retention'

const deletedAt = Date.parse('2026-12-01T12:00:00Z')
const DAY = 24 * 60 * 60 * 1000

describe('tombstone retention', () => {
  it('states the 90-day proposal', () => {
    expect(TOMBSTONE_RETENTION_DAYS).toBe(90)
    expect(TOMBSTONE_RETENTION_MS).toBe(90 * DAY)
    expect(tombstoneExpiresAt(deletedAt)).toBe(deletedAt + 90 * DAY)
  })

  it('keeps a tombstone while a trusted peer has not acknowledged it', () => {
    const verdict = tombstoneRetention({
      deletedAt,
      acknowledgedBy: ['peer-a'],
      trustedPeers: ['peer-a', 'peer-b'],
      now: deletedAt + 30 * DAY,
    })
    expect(verdict).toEqual({ purge: false, reason: 'waiting_for_peers', waitingFor: ['peer-b'] })
  })

  it('purges once every trusted peer has acknowledged, well before the window', () => {
    const verdict = tombstoneRetention({
      deletedAt,
      acknowledgedBy: ['peer-a', 'peer-b'],
      trustedPeers: ['peer-a', 'peer-b'],
      now: deletedAt + 2 * DAY,
    })
    expect(verdict).toEqual({ purge: true, reason: 'all_peers_acknowledged', waitingFor: [] })
  })

  it('purges at the window even if a peer never came back', () => {
    expect(
      tombstoneRetention({
        deletedAt,
        acknowledgedBy: [],
        trustedPeers: ['peer-a'],
        now: deletedAt + 90 * DAY,
      }),
    ).toEqual({ purge: true, reason: 'retention_window_elapsed', waitingFor: [] })
    expect(
      tombstoneRetention({
        deletedAt,
        acknowledgedBy: [],
        trustedPeers: ['peer-a'],
        now: deletedAt + 90 * DAY - 1,
      }).purge,
    ).toBe(false)
  })

  it('purges immediately when the device trusts no peers', () => {
    expect(
      tombstoneRetention({ deletedAt, acknowledgedBy: [], trustedPeers: [], now: deletedAt }),
    ).toEqual({ purge: true, reason: 'all_peers_acknowledged', waitingFor: [] })
  })

  it('ignores acknowledgements from peers it does not trust', () => {
    const verdict = tombstoneRetention({
      deletedAt,
      acknowledgedBy: ['stranger'],
      trustedPeers: ['peer-a'],
      now: deletedAt + DAY,
    })
    expect(verdict.waitingFor).toEqual(['peer-a'])
  })
})
