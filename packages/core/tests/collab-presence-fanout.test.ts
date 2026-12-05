import { describe, expect, it } from 'vitest'
import type { Participant } from '../src/collab-presence/state'
import {
  DEVICE_IDLE_MS,
  DEVICE_NAME_MAX,
  applyDeviceRules,
  deviceCount,
  deviceLabel,
  diffPresence,
  groupDeviceRows,
  visibleDevices,
  type DeviceRow,
  type SessionTabRow,
} from '../src/collaborative/presence-fanout'

function person(userId: string, state: Participant['state']): Participant {
  return {
    userId,
    state,
    deviceIds: ['d1'],
    tabIds: ['t1'],
    deviceCount: 1,
    tabCount: 1,
    joinedAt: 0,
    lastSeenAt: 0,
  }
}

const NOW = 1_000_000_000

describe('diffPresence', () => {
  it('emits joined, left and state events', () => {
    const before = [person('a', 'viewing'), person('b', 'active')]
    const after = [person('a', 'editing'), person('c', 'viewing')]
    expect(diffPresence(before, after)).toEqual([
      { type: 'presence.state', userId: 'a', state: 'editing' },
      { type: 'presence.joined', userId: 'c', state: 'viewing' },
      { type: 'presence.left', userId: 'b' },
    ])
  })

  it('emits nothing when nothing changed', () => {
    const before = [person('a', 'viewing')]
    expect(diffPresence(before, [person('a', 'viewing')])).toEqual([])
  })

  it('treats an invisible participant as left', () => {
    const before = [person('a', 'viewing'), person('b', 'active')]
    const after = [person('a', 'viewing')]
    expect(diffPresence(before, after)).toEqual([{ type: 'presence.left', userId: 'b' }])
  })
})

describe('device rules', () => {
  const recent: DeviceRow = {
    deviceId: 'd1',
    name: 'Laptop',
    lastSyncedAt: NOW - 1_000,
    joinedAt: 1,
  }
  const idle: DeviceRow = {
    deviceId: 'd2',
    name: 'Old phone',
    lastSyncedAt: NOW - DEVICE_IDLE_MS - 1,
    joinedAt: 2,
  }
  const second: DeviceRow = { deviceId: 'd3', name: 'Tablet', lastSyncedAt: NOW, joinedAt: 3 }

  it('leaves out a device idle for 30 days', () => {
    expect(visibleDevices([recent, idle, second], NOW).map((d) => d.deviceId)).toEqual(['d1', 'd3'])
  })

  it('counts only visible devices', () => {
    expect(deviceCount([recent, idle, second], NOW)).toBe(2)
  })

  it('keeps join order', () => {
    const late: DeviceRow = { deviceId: 'd4', name: 'Desktop', lastSyncedAt: NOW, joinedAt: 0 }
    expect(visibleDevices([recent, second, late], NOW).map((d) => d.deviceId)).toEqual([
      'd4',
      'd1',
      'd3',
    ])
  })

  it('truncates a long device name at 24 characters', () => {
    const label = deviceLabel('A very long device name that will not fit')
    expect(label.length).toBe(DEVICE_NAME_MAX)
    expect(label.endsWith('…')).toBe(true)
  })

  it('leaves a short name alone', () => {
    expect(deviceLabel('  Laptop  ')).toBe('Laptop')
  })

  it('applies the device rules to participants', () => {
    const participants = [person('a', 'viewing'), person('b', 'active')]
    const devices = new Map<string, DeviceRow[]>([
      ['a', [recent, idle]],
      ['b', [second]],
    ])
    const out = applyDeviceRules(participants, devices, NOW)
    expect(out[0]?.deviceIds).toEqual(['d1'])
    expect(out[0]?.deviceCount).toBe(1)
    expect(out[1]?.deviceCount).toBe(1)
  })

  it('keeps the state machine count when no device rows are loaded', () => {
    const participants = [person('a', 'viewing')]
    const out = applyDeviceRules(participants, new Map(), NOW)
    expect(out[0]?.deviceCount).toBe(1)
  })
})

describe('groupDeviceRows', () => {
  function tab(
    row: Pick<SessionTabRow, 'userId' | 'deviceId' | 'tabId'> & Partial<SessionTabRow>,
  ): SessionTabRow {
    return {
      state: 'active',
      lastSeenAt: NOW,
      joinedAt: 0,
      ...row,
    }
  }

  it("makes one row per device from that device's tabs", () => {
    const rows = groupDeviceRows(
      [
        tab({ userId: 'u1', deviceId: 'd1', tabId: 't1', state: 'viewing' }),
        tab({ userId: 'u1', deviceId: 'd1', tabId: 't2', state: 'editing' }),
      ],
      NOW,
    )
    const devices = rows.get('u1') ?? []
    expect(devices).toHaveLength(1)
    expect(devices[0].tabCount).toBe(2)
    expect(devices[0].state).toBe('editing')
  })

  it('keeps devices in join order and gives each its own state', () => {
    const rows = groupDeviceRows(
      [
        tab({ userId: 'u1', deviceId: 'later', tabId: 't1', joinedAt: 200, state: 'idle' }),
        tab({ userId: 'u1', deviceId: 'first', tabId: 't2', joinedAt: 100, state: 'active' }),
      ],
      NOW,
    )
    const devices = rows.get('u1') ?? []
    expect(devices.map((d) => d.deviceId)).toEqual(['first', 'later'])
    expect(devices.map((d) => d.state)).toEqual(['active', 'idle'])
  })

  it('leaves out an invisible tab', () => {
    const rows = groupDeviceRows(
      [tab({ userId: 'u1', deviceId: 'd1', tabId: 't1', state: 'invisible' })],
      NOW,
    )
    expect(rows.get('u1')).toBeUndefined()
  })

  it('drops a device past the idle cut', () => {
    const rows = groupDeviceRows(
      [tab({ userId: 'u1', deviceId: 'd1', tabId: 't1', lastSeenAt: NOW - DEVICE_IDLE_MS - 1 })],
      NOW,
    )
    expect(rows.get('u1')).toEqual([])
  })

  it('reads a device whose last beat is past the offline window as offline', () => {
    const rows = groupDeviceRows(
      [tab({ userId: 'u1', deviceId: 'd1', tabId: 't1', lastSeenAt: NOW - 120_000 })],
      NOW,
    )
    expect(rows.get('u1')?.[0].state).toBe('offline')
  })

  it('keeps two people apart', () => {
    const rows = groupDeviceRows(
      [
        tab({ userId: 'u1', deviceId: 'd1', tabId: 't1' }),
        tab({ userId: 'u2', deviceId: 'd2', tabId: 't2' }),
      ],
      NOW,
    )
    expect(rows.get('u1')?.map((d) => d.deviceId)).toEqual(['d1'])
    expect(rows.get('u2')?.map((d) => d.deviceId)).toEqual(['d2'])
  })
})
