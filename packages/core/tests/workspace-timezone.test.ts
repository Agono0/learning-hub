import { describe, expect, it } from 'vitest'
import {
  describeZoneChange,
  isNamedZone,
  resolveLocalTime,
  resolveScheduleZone,
  validateSettingValue,
  workspaceSettingDef,
  zoneForPerson,
} from '../src/workspace'

describe('named zones (WTZ-001 rule 2)', () => {
  it('accepts named IANA zones and refuses offsets', () => {
    expect(isNamedZone('Africa/Cairo')).toBe(true)
    expect(isNamedZone('America/Argentina/Buenos_Aires')).toBe(true)
    expect(isNamedZone('UTC')).toBe(true)
    for (const bad of ['+02:00', 'GMT+2', 'UTC+2', 'Nope/Zone', '', 5, null]) {
      expect(isNamedZone(bad)).toBe(false)
    }
  })
  it('is a registered setting that refuses an offset and leaves the billing zone alone', () => {
    expect(workspaceSettingDef('defaultTimezone')?.default).toBe('UTC')
    expect(validateSettingValue('defaultTimezone', 'Africa/Cairo')).toBeNull()
    expect(validateSettingValue('defaultTimezone', '+02:00')).toMatch(/named IANA/)
    expect(workspaceSettingDef('billingTimezone')?.type).toBe('timezone')
  })
})

describe('fallback only (WTZ-002 rule 1, WTZ-001 rule 4)', () => {
  it("keeps a schedule's own zone and falls back otherwise, naming the source", () => {
    expect(
      resolveScheduleZone({ scheduleZone: 'Asia/Tokyo', workspaceDefault: 'Africa/Cairo' }),
    ).toEqual({
      zone: 'Asia/Tokyo',
      source: 'own',
    })
    expect(resolveScheduleZone({ scheduleZone: null, workspaceDefault: 'Africa/Cairo' })).toEqual({
      zone: 'Africa/Cairo',
      source: 'workspace_default',
    })
  })
  it("a person's own zone wins and the workspace zone is still named", () => {
    expect(zoneForPerson({ personZone: 'Europe/Paris', workspaceDefault: 'Africa/Cairo' })).toEqual(
      {
        zone: 'Europe/Paris',
        workspaceZoneNamed: 'Africa/Cairo',
        source: 'own',
      },
    )
    expect(zoneForPerson({ personZone: null, workspaceDefault: 'Africa/Cairo' }).zone).toBe(
      'Africa/Cairo',
    )
  })
})

describe('daylight saving (WTZ-002 rule 3)', () => {
  const Z = 'America/New_York'
  it('fires at 09:00 local on both sides of a clock change', () => {
    expect(resolveLocalTime({ date: '2026-03-07', time: '09:00', zone: Z })).toEqual({
      instant: '2026-03-07T14:00:00.000Z',
      note: 'exact',
    })
    expect(resolveLocalTime({ date: '2026-03-09', time: '09:00', zone: Z })).toEqual({
      instant: '2026-03-09T13:00:00.000Z',
      note: 'exact',
    })
  })
  it('moves a nonexistent time forward past the gap', () => {
    const r = resolveLocalTime({ date: '2026-03-08', time: '02:30', zone: Z })
    expect(r.note).toBe('gap_moved_forward')
    expect(r.instant).toBe('2026-03-08T07:30:00.000Z')
  })
  it('uses the first occurrence of a repeated time', () => {
    const r = resolveLocalTime({ date: '2026-11-01', time: '01:30', zone: Z })
    expect(r.note).toBe('repeated_first_occurrence')
    expect(r.instant).toBe('2026-11-01T05:30:00.000Z')
  })
})

describe('the change screen (WTZ-003)', () => {
  const schedules = [
    { id: 'digest', label: 'Daily digest', zone: null },
    { id: 'auto1', label: 'Weekly automation', zone: 'Asia/Tokyo' },
    { id: 'auto2', label: 'Monthly automation', zone: null },
  ]
  it('lists what shifts and what does not, names the billing clock, and never catches up', () => {
    const d = describeZoneChange({ from: 'UTC', to: 'Africa/Cairo', schedules })
    expect(d.ok).toBe(true)
    if (d.ok) {
      expect(d.shifts.map((s) => s.id)).toEqual(['digest', 'auto2'])
      expect(d.unaffected.map((s) => s.id)).toEqual(['auto1'])
      expect(d.billingClockUnaffected).toBe(true)
      expect(d.catchUp).toBe(false)
    }
  })
  it('refuses an offset and a no-op change', () => {
    expect(describeZoneChange({ from: 'UTC', to: '+02:00', schedules }).ok).toBe(false)
    expect(describeZoneChange({ from: 'UTC', to: 'UTC', schedules }).ok).toBe(false)
  })
})
