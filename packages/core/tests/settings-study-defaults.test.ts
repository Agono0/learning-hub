import { describe, expect, it } from 'vitest'
import {
  SETTINGS_REGISTRY,
  STUDY_DEFAULT_DEFS,
  backupReminderDue,
  effectiveNewCardLimit,
  loadSetting,
  queueNotice,
  retentionPercent,
  syncableSettingIds,
} from '../src'

describe('study default settings', () => {
  it('are in the registry with the spec defaults', () => {
    const d = (id: string) => SETTINGS_REGISTRY.get(id)!.default
    expect(d('study.new-cards-per-day')).toBe(20)
    expect(d('study.review-cap')).toBe(200)
    expect(d('study.desired-retention')).toBe(0.9)
    expect(d('shortcuts.enabled')).toBe(true)
    expect(d('privacy.telemetry')).toBe(false)
    expect(d('sync.backup-reminder')).toBe(true)
    expect(d('sync.backup-interval-days')).toBe(30)
    for (const def of STUDY_DEFAULT_DEFS) expect(SETTINGS_REGISTRY.get(def.id)).toBe(def)
  })
  it('device settings never sync, account ones do', () => {
    const synced = new Set(syncableSettingIds(SETTINGS_REGISTRY))
    expect(synced.has('shortcuts.enabled')).toBe(false)
    expect(synced.has('privacy.telemetry')).toBe(false)
    expect(synced.has('study.review-cap')).toBe(true)
    expect(synced.has('sync.backup-reminder')).toBe(true)
  })
  it('invalid stored values fall back instead of crashing', () => {
    const f = (id: string, v: unknown) => loadSetting(SETTINGS_REGISTRY.get(id)!, v)
    expect(f('study.new-cards-per-day', 9999).value).toBe(20)
    expect(f('study.review-cap', 'x').fellBack).toBe(true)
    expect(f('study.desired-retention', 0.2).value).toBe(0.9)
    expect(f('privacy.telemetry', 'yes').value).toBe(false)
    expect(f('sync.backup-interval-days', 1).value).toBe(30)
  })
})

describe('queue rules', () => {
  it('deck override wins either way', () => {
    expect(effectiveNewCardLimit(20, 5)).toBe(5)
    expect(effectiveNewCardLimit(20, 50)).toBe(50)
    expect(effectiveNewCardLimit(20, null)).toBe(20)
    expect(effectiveNewCardLimit(20, 0)).toBe(0)
    expect(effectiveNewCardLimit(-3, undefined)).toBe(0)
  })
  it('explains a zero new-card cap and a reached review cap', () => {
    expect(
      queueNotice({ newCardLimit: 0, reviewCap: 200, reviewsDone: 0, reviewsDue: 5 }).notice,
    ).toBe('new-cards-off')
    expect(
      queueNotice({ newCardLimit: 20, reviewCap: 200, reviewsDone: 200, reviewsDue: 37 }),
    ).toEqual({ notice: 'review-cap-reached', heldForTomorrow: 37 })
    expect(
      queueNotice({ newCardLimit: 20, reviewCap: 200, reviewsDone: 190, reviewsDue: 30 }),
    ).toEqual({ notice: null, heldForTomorrow: 20 })
  })
  it('formats retention', () => expect(retentionPercent(0.9)).toBe(90))
})

describe('backup reminder', () => {
  const now = new Date('2026-12-01T00:00:00Z')
  it('is due with no backup, or one at least the interval old', () => {
    expect(
      backupReminderDue({ enabled: true, intervalDays: 30, lastBackupAt: null, now }).due,
    ).toBe(true)
    expect(
      backupReminderDue({
        enabled: true,
        intervalDays: 30,
        lastBackupAt: '2026-11-02T00:00:00Z',
        now,
      }).due,
    ).toBe(false)
    expect(
      backupReminderDue({
        enabled: true,
        intervalDays: 30,
        lastBackupAt: '2026-11-01T00:00:00Z',
        now,
      }).due,
    ).toBe(true)
  })
  it('is never due when off, and clamps a tiny interval to 7 days', () => {
    expect(
      backupReminderDue({ enabled: false, intervalDays: 30, lastBackupAt: null, now }).due,
    ).toBe(false)
    expect(
      backupReminderDue({
        enabled: true,
        intervalDays: 1,
        lastBackupAt: '2026-11-28T00:00:00Z',
        now,
      }).due,
    ).toBe(false)
  })
})

import { parseWholeNumber } from '../src'
describe('parseWholeNumber', () => {
  it('reads Western and Arabic digits and refuses the rest', () => {
    expect(parseWholeNumber('25')).toBe(25)
    expect(parseWholeNumber('٢٥')).toBe(25)
    expect(parseWholeNumber('۲۵')).toBe(25)
    expect(parseWholeNumber(' 7 ')).toBe(7)
    expect(parseWholeNumber('2.5')).toBeNull()
    expect(parseWholeNumber('-1')).toBeNull()
    expect(parseWholeNumber('')).toBeNull()
  })
})
