/**
 * The install-floor half of the device report (T5).
 *
 * The unit converged on one engine: `core/src/platform-report` computes every row from the rule
 * module that owns the behaviour. This file pins the section that came over from the second engine
 * — the install floor and the pairing socket — and the property that makes one engine worth having:
 * every row id in the report is unique, so two sections cannot quietly report the same rule twice.
 */
import { describe, expect, it } from 'vitest'
import {
  buildDeviceReport,
  defaultDeviceSnapshot,
  deviceReportRowCount,
  deviceReportRowIds,
  type ConnectionSnapshot,
  type DeviceSnapshot,
} from '../src/platform-report'

function snapshot(overrides: Partial<DeviceSnapshot> = {}): DeviceSnapshot {
  return { ...defaultDeviceSnapshot(), ...overrides }
}

function valueOf(sections: ReturnType<typeof buildDeviceReport>, id: string): string | undefined {
  for (const section of sections) {
    const found = section.rows.find((row) => row.id === id)
    if (found) return found.value
  }
  return undefined
}

describe('install floor and pairing socket', () => {
  it('reports the floor, the scope and the loopback socket from the modules that own them', () => {
    const sections = buildDeviceReport(snapshot())
    expect(valueOf(sections, 'floor.windows')).toBe('windows-10-22H2')
    expect(valueOf(sections, 'floor.scope')).toBe('per-user')
    expect(valueOf(sections, 'floor.loopback')).toBe('loopback-only · 47615')
    expect(valueOf(sections, 'floor.token')).toBe('constant-time')
    expect(valueOf(sections, 'floor.pairing-sync')).toBe('device-only')
  })

  it('says what an interrupted install and a downgrade do', () => {
    const sections = buildDeviceReport(snapshot())
    expect(valueOf(sections, 'floor.partial')).toBe('rollback')
    expect(valueOf(sections, 'floor.downgrade')).toBe('warn-then-proceed')
    expect(valueOf(sections, 'floor.integrity')).toBe('run')
  })

  it('carries the build age, because an internal build expires', () => {
    expect(valueOf(buildDeviceReport(snapshot({ buildAgeDays: 12 })), 'floor.build-age')).toBe(
      '12d',
    )
  })

  it('gives every row of the one report a unique id', () => {
    const sections = buildDeviceReport(snapshot())
    const ids = deviceReportRowIds(sections)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toHaveLength(deviceReportRowCount(sections))
  })

  it('labels every row through the catalog namespace the settings screen uses', () => {
    for (const section of buildDeviceReport(snapshot())) {
      expect(section.titleKey.startsWith('platform.device.section.')).toBe(true)
      for (const row of section.rows) {
        expect(row.labelKey.startsWith('platform.device.row.')).toBe(true)
      }
    }
  })
})

/**
 * The connection section (T5): the report's most time-sensitive fact is whether this device can talk
 * to us right now. The state and the banner are the engine's answer, passed in, so this section can
 * never disagree with the banner the reader is looking at.
 */
function connection(overrides: Partial<ConnectionSnapshot> = {}): ConnectionSnapshot {
  return {
    platformOnline: true,
    probeReachable: null,
    apiReachable: null,
    state: 'online',
    banner: 'none',
    transitions: 0,
    changed: false,
    ...overrides,
  }
}

describe('connection state', () => {
  it('reads a signal nothing measures as not measured, not as a state', () => {
    const sections = buildDeviceReport(snapshot({ connection: connection() }))
    expect(valueOf(sections, 'connection.probe')).toBe('not-measured')
    expect(valueOf(sections, 'connection.api')).toBe('not-measured')
  })

  it('says how much of the state rests on measurement rather than on the platform claim', () => {
    const platformOnly = buildDeviceReport(snapshot({ connection: connection() }))
    expect(valueOf(platformOnly, 'connection.basis')).toBe('platform-only')
    const measured = buildDeviceReport(
      snapshot({ connection: connection({ probeReachable: true, apiReachable: false }) }),
    )
    expect(valueOf(measured, 'connection.basis')).toBe('all-signals')
    expect(valueOf(measured, 'connection.api')).toBe('silent')
  })

  it('shows the state and the banner the engine computed, never a second opinion', () => {
    const sections = buildDeviceReport(
      snapshot({
        connection: connection({
          platformOnline: false,
          state: 'offline',
          banner: 'offline',
          changed: true,
          transitions: 1,
        }),
      }),
    )
    expect(valueOf(sections, 'connection.platform')).toBe('offline')
    expect(valueOf(sections, 'connection.state')).toBe('offline')
    expect(valueOf(sections, 'connection.banner')).toBe('offline')
    expect(valueOf(sections, 'connection.flaps')).toBe('1/4')
  })

  it('reports a server that is not answering as a different state from an offline reader', () => {
    const sections = buildDeviceReport(
      snapshot({
        connection: connection({
          probeReachable: true,
          apiReachable: false,
          state: 'server_down',
          banner: 'server',
        }),
      }),
    )
    expect(valueOf(sections, 'connection.state')).toBe('server-down')
    expect(valueOf(sections, 'connection.banner')).toBe('server')
  })

  it('leads the report, because it is the only section about right now', () => {
    const sections = buildDeviceReport(snapshot())
    expect(sections[0].id).toBe('connection')
  })
})

describe('the touch-target floors', () => {
  it('reports the two floors the app holds its own controls to, read from the module that declares them', () => {
    const sections = buildDeviceReport(snapshot())
    expect(valueOf(sections, 'input.coarse-target')).toBe('44px')
    expect(valueOf(sections, 'input.wcag-target')).toBe('24px')
  })
})
