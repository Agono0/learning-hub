import { describe, expect, it } from 'vitest'
import {
  BACKUP_CAUSE_WORDS,
  BACKUP_SCHEDULE_TEXT,
  SELF_HOSTED_GUIDANCE,
  backupFailureNotice,
  backupScreenState,
  drillDue,
  escalationFor,
  runDrill,
  type BackupRun,
} from '../src/admin/backups'

const good: BackupRun = {
  id: 'r1',
  startedAt: '2026-06-01T02:00:00Z',
  finishedAt: '2026-06-01T02:10:00Z',
  bytes: 1_000_000,
  outcome: 'succeeded',
  causeClass: null,
}

const bad: BackupRun = {
  id: 'r2',
  startedAt: '2026-06-02T02:00:00Z',
  finishedAt: '2026-06-02T02:05:00Z',
  bytes: null,
  outcome: 'failed',
  causeClass: 'storage',
}

describe('backup schedule and restore drills (BKP-001 to BKP-003)', () => {
  it('states the schedule and the last good backup with its time and size', () => {
    const screen = backupScreenState({ hosted: true, runs: [good, bad] })
    expect(screen.schedule).toBe(BACKUP_SCHEDULE_TEXT)
    expect(screen.guidance).toBeNull()
    expect(screen.lastSuccess).toEqual({ at: '2026-06-01T02:00:00Z', bytes: 1_000_000 })
    expect(screen.lastFailure?.failedAt).toBe('2026-06-02T02:00:00Z')
  })

  it('gives a self-hosted workspace the documented task instead of a schedule', () => {
    const screen = backupScreenState({ hosted: false, runs: [] })
    expect(screen.schedule).toBeNull()
    expect(screen.guidance).toBe(SELF_HOSTED_GUIDANCE)
    expect(screen.lastSuccess).toBeNull()
    expect(screen.lastFailure).toBeNull()
    expect(screen.ownerExportNote).toContain('on-demand export')
  })

  it('names both times, the cause class and the next step in a failure notice', () => {
    const notice = backupFailureNotice([bad, good])
    if (!notice) throw new Error('expected a notice')
    expect(notice.failedAt).toBe('2026-06-02T02:00:00Z')
    expect(notice.lastGoodAt).toBe('2026-06-01T02:00:00Z')
    expect(notice.causeClass).toBe('storage')
    expect(notice.causeWords).toBe(BACKUP_CAUSE_WORDS.storage)
    expect(notice.nextStep).toContain('retry')
    expect(notice.consecutiveFailures).toBe(1)
    expect(notice.escalation).toBe('notice')
    expect(notice.audit.action).toBe('backup.failed')
  })

  it('escalates repeated failures', () => {
    expect(escalationFor(1)).toBe('notice')
    expect(escalationFor(2)).toBe('owners')
    expect(escalationFor(3)).toBe('urgent')
    const notice = backupFailureNotice([bad, bad, bad, good])
    if (!notice) throw new Error('expected a notice')
    expect(notice.consecutiveFailures).toBe(3)
    expect(notice.escalation).toBe('urgent')
  })

  it('has no notice when the newest run succeeded', () => {
    expect(backupFailureNotice([good, bad])).toBeNull()
  })

  it('reports every drill check and says what it did not prove', () => {
    const drill = runDrill({
      sandbox: true,
      envelopeVersion: 1,
      manifestCounts: { notes: 10, cards: 5 },
      restoredCounts: { notes: 10, cards: 4 },
      spotReads: [{ name: 'a note body', ok: true }],
    })
    if (!drill.ok) throw new Error(drill.reason)
    expect(drill.checks).toHaveLength(4)
    expect(drill.checks.find((c) => c.name === 'row count: cards')?.outcome).toBe('fail')
    expect(drill.proven).toContain('envelope version')
    expect(drill.proven).toContain('row count: notes')
    expect(drill.proven).toContain('spot read: a note body')
    expect(drill.notProven[0]).toContain('does not prove a future restore')
    expect(drill.notProven.some((line) => line.includes('row count: cards'))).toBe(true)
    expect(drill.copyDestroyed).toBe(true)
    expect(drill.liveTouched).toBe(false)
  })

  it('refuses a drill that is not run in an isolated copy', () => {
    const drill = runDrill({
      sandbox: false,
      envelopeVersion: 1,
      manifestCounts: {},
      restoredCounts: {},
      spotReads: [],
    })
    expect(drill.ok).toBe(false)
    if (drill.ok) throw new Error('expected a refusal')
    expect(drill.reason).toContain('isolated copy')
  })

  it('nudges when a drill is due and never restores on its own', () => {
    expect(drillDue(null, '2026-06-10')).toMatchObject({ due: true, daysSince: null })
    const due = drillDue('2026-03-01', '2026-06-10')
    expect(due.due).toBe(true)
    expect(due.daysSince).toBe(101)
    expect(due.note).toContain('never restores over this workspace')
    expect(drillDue('2026-06-01', '2026-06-10').due).toBe(false)
  })
})
