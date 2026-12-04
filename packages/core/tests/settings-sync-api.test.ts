/** SET-2: the rules behind /api/settings/sync. */
import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '../src/settings/registry'
import { encodeValue } from '../src/settings/encoded-values'
import {
  planSyncWrites,
  writesSince,
  SYNC_CLOCK_SKEW_MS,
  SYNC_WRITE_LIMIT,
} from '../src/settings/sync-api'
import type { SettingWrite } from '../src/state/sync'

const defs = [...SETTINGS_REGISTRY.values()]
const synced = defs.find((d) => d.scope !== 'device' && typeof d.default === 'boolean')!
const device = defs.find((d) => d.scope === 'device')!
const NOW = 1_800_000_000_000
const on = encodeValue(true)
const off = encodeValue(false)

describe('planSyncWrites', () => {
  it('has a synced boolean setting and a device setting to test with', () => {
    expect(synced).toBeDefined()
    expect(device).toBeDefined()
  })

  it('accepts a valid write for an account setting', () => {
    const plan = planSyncWrites({
      device: 'phone',
      incoming: [{ key: synced.id, value: on, at: NOW - 10 }],
      stored: new Map(),
      now: NOW,
    })
    expect(plan.accepted).toEqual([{ device: 'phone', key: synced.id, value: on, at: NOW - 10 }])
    expect(plan.refused).toEqual([])
  })

  it('refuses unknown ids, device-scope ids and values the registry would not load', () => {
    const plan = planSyncWrites({
      device: 'phone',
      incoming: [
        { key: 'no.such.setting', value: on, at: NOW },
        { key: device.id, value: encodeValue(device.default), at: NOW },
        { key: synced.id, value: '"not a boolean"', at: NOW },
      ],
      stored: new Map(),
      now: NOW,
    })
    expect(plan.accepted).toEqual([])
    expect(plan.refused.map((r) => r.reason).sort()).toEqual(
      ['device-scope', 'invalid-value', 'unknown'].sort(),
    )
  })

  it('holds a clock that runs ahead to five minutes past the server time', () => {
    const plan = planSyncWrites({
      device: 'phone',
      incoming: [{ key: synced.id, value: on, at: NOW + 10 * 86_400_000 }],
      stored: new Map(),
      now: NOW,
    })
    expect(plan.accepted[0]!.at).toBe(NOW + SYNC_CLOCK_SKEW_MS)
  })

  it('refuses a write older than the stored one and flags a newer one from another device', () => {
    const stored = new Map<string, SettingWrite>([
      [synced.id, { device: 'laptop', key: synced.id, value: on, at: NOW - 1000 }],
    ])
    const older = planSyncWrites({
      device: 'phone',
      incoming: [{ key: synced.id, value: off, at: NOW - 5000 }],
      stored,
      now: NOW,
    })
    expect(older.refused).toEqual([{ key: synced.id, reason: 'older' }])
    expect(older.accepted).toEqual([])
    const newer = planSyncWrites({
      device: 'phone',
      incoming: [{ key: synced.id, value: off, at: NOW - 10 }],
      stored,
      now: NOW,
    })
    expect(newer.accepted).toHaveLength(1)
    expect(newer.conflicts).toEqual([synced.id])
  })

  it('settles a tie by device name, so both devices converge', () => {
    const stored = new Map<string, SettingWrite>([
      [synced.id, { device: 'a-laptop', key: synced.id, value: on, at: NOW - 100 }],
    ])
    const plan = planSyncWrites({
      device: 'z-phone',
      incoming: [{ key: synced.id, value: off, at: NOW - 100 }],
      stored,
      now: NOW,
    })
    expect(plan.accepted[0]!.device).toBe('z-phone')
  })

  it('keeps the newest of two writes to one id in a request and caps the request size', () => {
    const plan = planSyncWrites({
      device: 'phone',
      incoming: [
        { key: synced.id, value: on, at: NOW - 50 },
        { key: synced.id, value: off, at: NOW - 20 },
      ],
      stored: new Map(),
      now: NOW,
    })
    expect(plan.accepted).toHaveLength(1)
    expect(plan.accepted[0]!.value).toBe(off)
    const many = Array.from({ length: SYNC_WRITE_LIMIT + 50 }, (_, i) => ({
      key: `no.such.${i}`,
      value: on,
      at: NOW,
    }))
    const capped = planSyncWrites({ device: 'phone', incoming: many, stored: new Map(), now: NOW })
    expect(capped.refused).toHaveLength(SYNC_WRITE_LIMIT)
  })
})

describe('writesSince', () => {
  it('returns later writes from other devices, oldest first', () => {
    const stored: SettingWrite[] = [
      { device: 'phone', key: synced.id, value: on, at: 30 },
      { device: 'laptop', key: synced.id, value: off, at: 20 },
      { device: 'laptop', key: 'gone.setting', value: on, at: 25 },
    ]
    expect(writesSince(stored, 10, 'phone')).toEqual([stored[1]])
    expect(writesSince(stored, 20, 'phone')).toEqual([])
  })
})
