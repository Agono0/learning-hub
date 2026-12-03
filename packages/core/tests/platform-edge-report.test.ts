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
    expect(valueOf(buildDeviceReport(snapshot({ buildAgeDays: 12 })), 'floor.build-age')).toBe('12d')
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
