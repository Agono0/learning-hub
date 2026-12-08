/**
 * Snapshot retention (spec 17.09 CNV-008, the SNAP-1 half that had no test).
 *
 * What this holds, in the order the module states it: the workspace opt-in
 * defaults off and is what lets a lossy conversion keep its source, a degraded
 * conversion keeps it whatever the setting says, the stored row caps at 8 MB and
 * carries its own expiry so a later change to the constant cannot move a snapshot
 * that already exists, the countdown never goes negative, and the purge plan and
 * its audit row name what was deleted and why.
 *
 * Every function here takes `now`, so these are plain calls with fixed instants.
 */
import { describe, expect, it } from 'vitest'
import {
  SNAPSHOT_DEFAULT_KEEP_SOURCE,
  snapshotDaysLeft,
  snapshotDeleteEarlierAllowed,
  snapshotKeepDecision,
  snapshotPurgeAudit,
  snapshotPurgeDue,
  snapshotPurgePlan,
  snapshotRecord,
  snapshotReportKey,
  snapshotRetentionDays,
  snapshotSwitchLabel,
} from '../src/convert/snapshot-retention'

const KEPT_AT = '2026-12-07T10:00:00.000Z'
/** Thirty days after KEPT_AT, which is what the row must store rather than recompute. */
const EXPIRES_AT = '2027-01-06T10:00:00.000Z'

describe('the per-workspace opt-in', () => {
  it('is off for a workspace that never turned it on', () => {
    expect(SNAPSHOT_DEFAULT_KEEP_SOURCE).toBe(false)
  })

  it('says what it is set to, not only a colour', () => {
    expect(snapshotSwitchLabel(true)).toBe('s6l.snapshot.switchOn')
    expect(snapshotSwitchLabel(false)).toBe('s6l.snapshot.switchOff')
  })
})

describe('what a conversion keeps', () => {
  it('keeps a degraded source even with the setting off', () => {
    expect(snapshotKeepDecision('degraded', false)).toEqual({ keep: true, reason: 'degraded' })
  })

  it('keeps a lossy source only when the workspace turned the setting on', () => {
    expect(snapshotKeepDecision('lossy', false)).toEqual({ keep: false, reason: null })
    expect(snapshotKeepDecision('lossy', true)).toEqual({ keep: true, reason: 'setting' })
  })

  it('never keeps a clean source, setting or not', () => {
    expect(snapshotKeepDecision('clean', true)).toEqual({ keep: false, reason: null })
    expect(snapshotKeepDecision('clean', false)).toEqual({ keep: false, reason: null })
  })
})

describe('the stored row', () => {
  it('records the capped html, its byte size, and the expiry it will be purged on', () => {
    expect(snapshotRecord('<p>hi</p>', KEPT_AT)).toEqual({
      html: '<p>hi</p>',
      bytes: 9,
      keptAt: KEPT_AT,
      expiresAt: EXPIRES_AT,
      truncated: false,
    })
  })

  it('counts bytes, not characters', () => {
    // Two UTF-8 bytes for one character: a size shown to the person is the disk size.
    expect(snapshotRecord('é', KEPT_AT).bytes).toBe(2)
  })

  it('caps the document at 8 MB and says it was cut', () => {
    const huge = 'a'.repeat(8 * 1024 * 1024 + 10)
    const row = snapshotRecord(huge, KEPT_AT)
    expect(row.bytes).toBe(8 * 1024 * 1024)
    expect(row.html).toHaveLength(8 * 1024 * 1024)
    expect(row.truncated).toBe(true)
  })
})

describe('the countdown', () => {
  it('reads whole days left, thirty at the moment it was kept', () => {
    expect(snapshotDaysLeft(EXPIRES_AT, KEPT_AT)).toBe(30)
  })

  it('reads zero on the expiry day and never negative after it', () => {
    expect(snapshotDaysLeft(EXPIRES_AT, EXPIRES_AT)).toBe(0)
    expect(snapshotDaysLeft(EXPIRES_AT, '2027-02-01T00:00:00.000Z')).toBe(0)
  })

  it('rounds a part-day up, so the last day is not shown as gone', () => {
    expect(snapshotDaysLeft(EXPIRES_AT, '2027-01-05T10:00:00.001Z')).toBe(1)
    expect(snapshotDaysLeft(EXPIRES_AT, '2026-12-08T10:00:00.000Z')).toBe(29)
  })
})

describe('the purge', () => {
  it('is due at the stored instant, not one millisecond before it', () => {
    expect(snapshotPurgeDue(EXPIRES_AT, '2027-01-06T09:59:59.999Z')).toBe(false)
    expect(snapshotPurgeDue(EXPIRES_AT, EXPIRES_AT)).toBe(true)
    expect(snapshotPurgeDue(EXPIRES_AT, '2027-01-07T00:00:00.000Z')).toBe(true)
  })

  it('plans only the captures whose own expiry has passed', () => {
    const rows = [
      { captureId: 1, expiresAt: '2026-12-01T00:00:00.000Z' },
      { captureId: 2, expiresAt: '2027-02-01T00:00:00.000Z' },
      { captureId: 3, expiresAt: '2026-12-20T00:00:00.000Z' },
    ]
    expect(snapshotPurgePlan(rows, EXPIRES_AT)).toEqual([1, 3])
    expect(snapshotPurgePlan([], EXPIRES_AT)).toEqual([])
  })

  it('writes one audit row per deleted snapshot, with size and reason', () => {
    expect(
      snapshotPurgeAudit({
        workspaceId: 'ws-1',
        captureId: 7,
        snapshotBytes: 2048,
        now: KEPT_AT,
        reason: 'thirty-days',
        actor: 'purge-job',
      }),
    ).toEqual({
      workspaceId: 'ws-1',
      captureId: 7,
      snapshotBytes: 2048,
      purgedAt: KEPT_AT,
      reason: 'thirty-days',
      actor: 'purge-job',
    })
    // The person deleting it themselves is a different reason on the same row.
    expect(
      snapshotPurgeAudit({
        workspaceId: 'ws-1',
        captureId: 8,
        snapshotBytes: 10,
        now: KEPT_AT,
        reason: 'person',
        actor: 'member-3',
      }).reason,
    ).toBe('person')
  })
})

describe('the two numbers the screen states', () => {
  it('reads its retention from the policy constant, so the sentence and the job cannot drift', () => {
    expect(snapshotRetentionDays()).toBe(30)
  })

  it('always allows deleting a snapshot earlier', () => {
    expect(snapshotDeleteEarlierAllowed()).toBe(true)
  })
})

describe('what the conversion report says about the source', () => {
  it('names the days left when a snapshot exists and a countdown is needed', () => {
    expect(
      snapshotReportKey({
        hasSnapshot: true,
        daysLeft: 12,
        state: 'degraded',
        settingEnabled: false,
      }),
    ).toBe('s6l.snapshot.keptDaysLeft')
    expect(
      snapshotReportKey({
        hasSnapshot: true,
        daysLeft: null,
        state: 'degraded',
        settingEnabled: false,
      }),
    ).toBe('s6l.snapshot.kept')
  })

  it('never offers a source it did not keep', () => {
    expect(
      snapshotReportKey({
        hasSnapshot: false,
        daysLeft: null,
        state: 'lossy',
        settingEnabled: false,
      }),
    ).toBe('s6l.snapshot.notKeptOff')
    expect(
      snapshotReportKey({
        hasSnapshot: false,
        daysLeft: null,
        state: 'clean',
        settingEnabled: true,
      }),
    ).toBe('s6l.snapshot.notKeptClean')
    expect(
      snapshotReportKey({
        hasSnapshot: false,
        daysLeft: null,
        state: 'degraded',
        settingEnabled: false,
      }),
    ).toBe('s6l.snapshot.notKeptGone')
  })
})
