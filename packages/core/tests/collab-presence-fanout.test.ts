import { describe, expect, it } from 'vitest'
import type { Participant } from '../src/collab-presence/state'
import {
  DEVICE_IDLE_MS,
  DEVICE_NAME_MAX,
  applyDeviceRules,
  deviceCount,
  deviceLabel,
  diffPresence,
  visibleDevices,
  type DeviceRow,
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
