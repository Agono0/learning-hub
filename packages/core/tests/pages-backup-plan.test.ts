import { describe, expect, it } from 'vitest'
import {
  BACKUP_PART_BYTES,
  PAUSE_AFTER_FAILURES,
  afterFailure,
  buildBackupManifest,
  canBackup,
  canStartBackup,
  checkBackupSchema,
  healthLine,
  includeVault,
  initialSchedule,
  isLate,
  nextRunDay,
  planParts,
  planRestore,
  prune,
  reduceSchedule,
  showBackupBanner,
  snoozeUntil,
  spaceCheck,
  validateDestinationPath,
  validateKeep,
  verifyBackup,
  verifyReportText,
} from '../src/pages'

const enc = (s: string) => new TextEncoder().encode(s)
const DAY = 86_400_000

describe('build plan (PGS-340)', () => {
  it('splits over 2 GB into parts of at most 1 GB', () => {
    expect(planParts(10)).toEqual([10])
    expect(planParts(2 * 1024 ** 3)).toEqual([2 * 1024 ** 3])
    const parts = planParts(2 * 1024 ** 3 + 5)
    expect(parts).toHaveLength(3)
    expect(parts.every((p) => p <= BACKUP_PART_BYTES)).toBe(true)
    expect(parts.reduce((a, b) => a + b, 0)).toBe(2 * 1024 ** 3 + 5)
  })
  it('limits whole workspace backups to admins', () => {
    expect(canBackup('workspace', 'member', true)).toEqual({ ok: false, reason: 'not-admin' })
    expect(canBackup('workspace', 'admin', false)).toEqual({ ok: true })
    expect(canBackup('space', 'member', true)).toEqual({ ok: true })
  })
  it('leaves vault out unless opted in with the right passphrase', () => {
    expect(includeVault(false, true)).toEqual({ include: false, note: null })
    expect(includeVault(true, false)).toEqual({ include: false, note: 'vault-passphrase-wrong' })
    expect(includeVault(true, true).include).toBe(true)
  })
  it('records checksums in path order', () => {
    const m = buildBackupManifest({
      appVersion: '1',
      schemaVersion: 63,
      createdAt: 5,
      scope: { kind: 'workspace', id: 'w' },
      pages: 2,
      entries: new Map([
        ['b.md', enc('bb')],
        ['a.md', enc('a')],
      ]),
    })
    expect(m.files.map((f) => f.path)).toEqual(['a.md', 'b.md'])
    expect(m.files[0]!.bytes).toBe(1)
    expect(m.files[0]!.checksum).toHaveLength(16)
  })
})

describe('destinations (PGS-342)', () => {
  it('refuses empty, traversal and app data paths', () => {
    expect(validateDestinationPath(' ', '/data')).toEqual({ ok: false, problem: 'empty' })
    expect(validateDestinationPath('/x/../etc', '/data')).toEqual({
      ok: false,
      problem: 'traversal',
    })
    expect(validateDestinationPath('/data/app/backups', '/data/app')).toEqual({
      ok: false,
      problem: 'inside-app-data',
    })
    expect(validateDestinationPath('C:\\Data\\App\\x', 'c:/data/app')).toEqual({
      ok: false,
      problem: 'inside-app-data',
    })
    expect(validateDestinationPath('/data/apple', '/data/app')).toEqual({ ok: true })
    expect(validateDestinationPath('/mnt/backups', '/data/app')).toEqual({ ok: true })
  })
  it('needs twice the estimate free, warns when unknown', () => {
    expect(spaceCheck(100, 50)).toEqual({ ok: true, warn: false })
    expect(spaceCheck(99, 50)).toEqual({ ok: false, needed: 100 })
    expect(spaceCheck(null, 50)).toEqual({ ok: true, warn: true })
  })
})

describe('schedule (PGS-341)', () => {
  it('keeps 1 to 30', () => {
    expect(validateKeep(7)).toEqual({ ok: true })
    expect(validateKeep(0)).toEqual({ ok: false, range: [1, 30] })
    expect(validateKeep(31).ok).toBe(false)
    expect(validateKeep(1.5).ok).toBe(false)
  })
  it('clamps monthly day 31 to the month end', () => {
    expect(nextRunDay('monthly', { y: 2026, m: 1, d: 31 }, 31)).toEqual({ y: 2026, m: 2, d: 28 })
    expect(nextRunDay('monthly', { y: 2026, m: 12, d: 31 }, 31)).toEqual({ y: 2027, m: 1, d: 31 })
    expect(nextRunDay('weekly', { y: 2026, m: 12, d: 28 })).toEqual({ y: 2027, m: 1, d: 4 })
    expect(nextRunDay('daily', { y: 2026, m: 2, d: 28 })).toEqual({ y: 2026, m: 3, d: 1 })
  })
  it('retries, notifies, then pauses after three failures', () => {
    let s = reduceSchedule(initialSchedule, { type: 'start' })
    expect(canStartBackup(s)).toBe(false)
    s = reduceSchedule(s, { type: 'failure', at: 1 })
    expect(afterFailure(s)).toBe('retry')
    s = reduceSchedule(s, { type: 'failure', at: 2 })
    expect(afterFailure(s)).toBe('notify-admins')
    s = reduceSchedule(s, { type: 'failure', at: 3 })
    expect(s.failures).toBe(PAUSE_AFTER_FAILURES)
    expect(afterFailure(s)).toBe('paused')
    expect(canStartBackup(s)).toBe(false)
    s = reduceSchedule(s, { type: 'resume' })
    expect(canStartBackup(s)).toBe(true)
    expect(reduceSchedule(s, { type: 'success', at: 9 })).toMatchObject({
      failures: 0,
      lastGoodAt: 9,
    })
  })
  it('flags late runs and prunes only after a verified newer backup', () => {
    expect(isLate(10, 11)).toBe(true)
    const rows = [
      { name: 'd1', createdAt: 1, verified: true },
      { name: 'd2', createdAt: 2, verified: true },
      { name: 'd3', createdAt: 3, verified: true },
      { name: 'bad', createdAt: 4, verified: false },
    ]
    expect(prune(rows, 2)).toEqual(['d1'])
    expect(prune([{ name: 'n', createdAt: 5, verified: null }, ...rows.slice(0, 2)], 1)).toEqual([
      'd1',
    ])
    expect(prune([{ name: 'n', createdAt: 5, verified: null }], 1)).toEqual([])
  })
})

describe('verify (PGS-343)', () => {
  const entries = new Map([
    ['a.md', enc('alpha')],
    ['b.md', enc('beta')],
  ])
  const manifest = buildBackupManifest({
    appVersion: '1',
    schemaVersion: 1,
    createdAt: 0,
    scope: { kind: 'workspace', id: 'w' },
    pages: 2,
    entries,
  })
  it('passes intact files', () => {
    expect(verifyBackup(manifest, entries)).toMatchObject({ ok: 2, verdict: 'verified' })
  })
  it('names missing and corrupt files and caps the list at 20', () => {
    const r = verifyBackup(manifest, new Map([['a.md', enc('ALPHA')]]))
    expect(r).toMatchObject({ ok: 0, missing: 1, corrupt: 1, verdict: 'failed' })
    expect(r.problems).toEqual([
      { path: 'a.md', problem: 'corrupt' },
      { path: 'b.md', problem: 'missing' },
    ])
    const big = buildBackupManifest({
      appVersion: '1',
      schemaVersion: 1,
      createdAt: 0,
      scope: { kind: 'space', id: 's' },
      pages: 0,
      entries: new Map(
        Array.from({ length: 30 }, (_, i) => [`f${i}`, enc(String(i))] as [string, Uint8Array]),
      ),
    })
    const rr = verifyBackup(big, new Map())
    expect(rr.missing).toBe(30)
    expect(rr.problems).toHaveLength(20)
    expect(verifyReportText(rr)).toContain('and 10 more')
  })
  it('reports a missing manifest', () => {
    expect(verifyBackup(null, entries).verdict).toBe('no-manifest')
    expect(verifyReportText(verifyBackup(manifest, entries))).toBe(
      'verdict: verified\nok: 2\nmissing: 0\ncorrupt: 0',
    )
  })
})

describe('restore (PGS-344)', () => {
  it('refuses newer schemas and names migration steps for older ones', () => {
    expect(checkBackupSchema(64, 63)).toEqual({ kind: 'refuse-newer', backup: 64, app: 63 })
    expect(checkBackupSchema(63, 63)).toEqual({ kind: 'same' })
    expect(checkBackupSchema(60, 63)).toEqual({
      kind: 'migrate',
      from: 60,
      to: 63,
      steps: [61, 62, 63],
    })
  })
  it('gives conflicting ids new ids, rewrites links and keeps dead links', () => {
    const plan = planRestore(
      [
        { id: 'p1', parentId: null, links: ['p2', 'outside'] },
        { id: 'p2', parentId: 'p1', links: ['p1'] },
      ],
      new Set(['p1']),
      (old) => `${old}-r`,
    )
    expect([...plan.idMap]).toEqual([['p1', 'p1-r']])
    expect(plan.pages[0]).toEqual({ id: 'p1-r', parentId: null, links: ['p2', 'outside'] })
    expect(plan.pages[1]).toEqual({ id: 'p2', parentId: 'p1-r', links: ['p1-r'] })
    expect(plan.deadLinks).toEqual([{ from: 'p1-r', to: 'outside' }])
  })
})

describe('health (PGS-345)', () => {
  const base = {
    now: 100 * DAY,
    lastBackupAt: 80 * DAY,
    pages: 50,
    isAdmin: true,
    onSettingsPage: true,
  }
  it('shows one banner after 14 days to admins on settings only', () => {
    expect(showBackupBanner(base)).toBe(true)
    expect(showBackupBanner({ ...base, lastBackupAt: 90 * DAY })).toBe(false)
    expect(showBackupBanner({ ...base, isAdmin: false })).toBe(false)
    expect(showBackupBanner({ ...base, onSettingsPage: false })).toBe(false)
    expect(showBackupBanner({ ...base, pages: 9 })).toBe(false)
    expect(showBackupBanner({ ...base, lastBackupAt: null })).toBe(true)
  })
  it('snoozes for 7 days and restarts the timer on a restore', () => {
    expect(showBackupBanner({ ...base, snoozedUntil: snoozeUntil(base.now) })).toBe(false)
    expect(showBackupBanner({ ...base, snoozedUntil: base.now - 1 })).toBe(true)
    expect(showBackupBanner({ ...base, restoredAt: 95 * DAY })).toBe(false)
  })
  it('builds the health line', () => {
    expect(healthLine({ ...base, lastBackupAt: null }).kind).toBe('none')
    expect(healthLine({ ...base, paused: true }).kind).toBe('paused')
    expect(healthLine({ ...base, verifyState: 'failed' }).kind).toBe('failed')
    expect(healthLine({ ...base, lastBackupBytes: 5, verifyState: 'verified' })).toMatchObject({
      kind: 'ok',
      bytes: 5,
      verify: 'verified',
    })
  })
})
