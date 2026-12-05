/**
 * Retention, backups, drills, deletion and export (spec 22/05 REL-601 … REL-606).
 */
import { describe, expect, it } from 'vitest'
import {
  BACKUP_POLICY,
  DRILL_CHECKS,
  RETENTION_SCHEDULE,
  anonymiseKeptRecord,
  backupAlert,
  backupsToExpire,
  buildExportManifest,
  checkDeletion,
  deletionScreen,
  drillIsStale,
  exportExpiry,
  planRetention,
  recordRetentionRun,
  recoveryPointStatement,
  reportDrill,
  reusableExport,
  ruleFor,
  uncoveredTables,
  validateBackupRun,
  type BackupRun,
} from '../src/data-lifecycle'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 11, 1)

describe('retention schedule (REL-601)', () => {
  it('gives every rule a reason and an action', () => {
    for (const rule of RETENTION_SCHEDULE) {
      expect(rule.reason.length).toBeGreaterThan(5)
      expect(['delete', 'anonymise', 'keep-while-parent-exists']).toContain(rule.action)
    }
  })

  it('flags a table that is not in the schedule', () => {
    expect(uncoveredTables(['reviews', 'new_thing', 'drafts'])).toEqual(['new_thing'])
  })

  it('plans only rows past their period, in batches', () => {
    const rows = Array.from({ length: 5 }, (_, i) => ({ id: `r${i}`, at: NOW - 100 * DAY }))
    rows.push({ id: 'fresh', at: NOW - 10 * DAY })
    const plan = planRetention('telemetry', rows, NOW, 2)
    expect(plan.batches.map((b) => b.length)).toEqual([2, 2, 1])
    expect(plan.batches.flat()).not.toContain('fresh')
  })

  it('skips an exempt row and says why', () => {
    const plan = planRetention(
      'support-reports',
      [
        { id: 'a', at: NOW - 900 * DAY, exemption: 'open-support-case' },
        { id: 'b', at: NOW - 900 * DAY },
      ],
      NOW,
    )
    expect(plan.batches.flat()).toEqual(['b'])
    expect(plan.skipped).toEqual([{ id: 'a', why: 'open-support-case' }])
  })

  it('never deletes a certificate while its course exists', () => {
    const plan = planRetention(
      'certificates',
      [
        { id: 'c1', at: 0, parentExists: true },
        { id: 'c2', at: 0, parentExists: false },
      ],
      NOW,
    )
    expect(plan.batches.flat()).toEqual(['c2'])
    expect(plan.skipped).toEqual([{ id: 'c1', why: 'parent-exists' }])
  })

  it('records counts and a time, no row content', () => {
    const plan = planRetention('sessions', [{ id: 'x', at: 0 }], NOW)
    const record = recordRetentionRun(plan, NOW)
    expect(record).toEqual({
      kind: 'sessions',
      deletedCount: 0,
      anonymisedCount: 1,
      ranAt: NOW,
      error: null,
    })
  })

  it('throws for an unknown kind and a bad batch size', () => {
    expect(() => ruleFor('nope')).toThrow(/No retention rule/)
    expect(() => planRetention('drafts', [], NOW, 0)).toThrow(/batchSize/)
  })
})

describe('backups (REL-602)', () => {
  const ok = (startedAt: number): BackupRun => ({
    startedAt,
    finishedAt: startedAt + 1,
    sizeBytes: 10,
    checksum: 'abc',
    state: 'ok',
  })
  const bad = (startedAt: number): BackupRun => ({
    startedAt,
    finishedAt: null,
    sizeBytes: 0,
    checksum: null,
    state: 'failed',
  })

  it('requires a checksum on a good backup', () => {
    expect(validateBackupRun(ok(1))).toEqual([])
    expect(validateBackupRun({ ...ok(1), checksum: null }).length).toBe(1)
  })

  it('alerts after two consecutive failures only', () => {
    expect(backupAlert([bad(2), ok(1)])).toBe(false)
    expect(backupAlert([bad(3), bad(2), ok(1)])).toBe(true)
    expect(backupAlert([bad(1)])).toBe(false)
  })

  it('expires backups older than the keep window', () => {
    const old = ok(NOW - (BACKUP_POLICY.keepDays + 1) * DAY)
    expect(backupsToExpire([old, ok(NOW - DAY)], NOW)).toEqual([old])
  })

  it('states the recovery point from the schedule constant', () => {
    expect(recoveryPointStatement()).toContain(String(BACKUP_POLICY.recoveryPointHours))
    expect(BACKUP_POLICY.recoveryPointHours).toBe(BACKUP_POLICY.intervalHours)
  })
})

describe('restore drill (REL-603)', () => {
  const base = { ranAt: NOW, backupRunStartedAt: NOW - DAY, durationSeconds: 90 }

  it('reports a full drill', () => {
    expect(reportDrill({ ...base, passed: DRILL_CHECKS, failed: [] }).outcome).toBe('full')
  })

  it('names what was not checked on a partial drill', () => {
    const report = reportDrill({ ...base, passed: ['row-counts'], failed: [] })
    expect(report.outcome).toBe('partial')
    expect(report.notChecked).toEqual(['object-files-readable', 'known-record-present'])
  })

  it('raises an S2 on a failed drill', () => {
    expect(reportDrill({ ...base, passed: [], failed: ['row-counts'] }).raiseS2).toBe(true)
  })

  it('flags a drill older than 45 days', () => {
    expect(drillIsStale(NOW - 44 * DAY, NOW)).toBe(false)
    expect(drillIsStale(NOW - 46 * DAY, NOW)).toBe(true)
    expect(drillIsStale(null, NOW)).toBe(true)
  })
})

describe('account deletion (REL-604)', () => {
  it('lists three groups with a reason for what is kept', () => {
    const screen = deletionScreen()
    expect(screen.immediately.length).toBeGreaterThan(5)
    expect(screen.within30Days.length).toBe(1)
    for (const kept of screen.kept) expect(kept.reason).toMatch(/no name/)
    expect(screen.irreversibleNotice).toMatch(/cannot be undone/)
  })

  it('requires the account email, ignoring case and spaces', () => {
    expect(
      checkDeletion({ accountEmail: 'a@b.co', typedEmail: ' A@B.co ', sharedCourses: [] }).ok,
    ).toBe(true)
    expect(
      checkDeletion({ accountEmail: 'a@b.co', typedEmail: 'x@b.co', sharedCourses: [] }),
    ).toEqual({
      ok: false,
      reason: 'email-mismatch',
    })
  })

  it('refuses while the user owns a shared course and names it', () => {
    const decision = checkDeletion({
      accountEmail: 'a@b.co',
      typedEmail: 'a@b.co',
      sharedCourses: [{ id: 'c1', title: 'Anatomy' }],
    })
    expect(decision).toEqual({
      ok: false,
      reason: 'owns-shared-courses',
      courses: [{ id: 'c1', title: 'Anatomy' }],
    })
  })

  it('strips the user link and name from a kept record', () => {
    expect(
      anonymiseKeptRecord({ userId: 'u', name: 'N', email: 'e', courseId: 'c', issuedAt: 1 }),
    ).toEqual({
      courseId: 'c',
      issuedAt: 1,
    })
  })
})

describe('export (REL-606)', () => {
  it('states what it includes and leaves out, delivered as a download', () => {
    const manifest = buildExportManifest({ cards: 3, 'cards-and-decks': 12, tasks: 2 })
    expect(manifest.delivery).toBe('download')
    expect(manifest.leavesOut.length).toBe(3)
    expect(manifest.counts['cards-and-decks']).toBe(12)
    expect(manifest.counts.grants).toBe(0)
    expect(manifest.counts).not.toHaveProperty('cards')
  })

  it('expires seven days after ready', () => {
    expect(exportExpiry(NOW)).toBe(NOW + 7 * DAY)
  })

  it('reuses an unexpired ready file and ignores expired ones', () => {
    const ready = {
      id: 'e1',
      userId: 'u',
      requestedAt: NOW - DAY,
      readyAt: NOW - DAY,
      expiresAt: NOW + 5 * DAY,
      counts: {},
    }
    const expired = { ...ready, id: 'e0', expiresAt: NOW - 1 }
    expect(reusableExport([expired, ready], 'u', NOW)?.id).toBe('e1')
    expect(reusableExport([expired], 'u', NOW)).toBeNull()
    expect(reusableExport([ready], 'other', NOW)).toBeNull()
  })
})
