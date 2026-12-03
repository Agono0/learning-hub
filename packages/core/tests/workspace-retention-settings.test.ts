import { describe, expect, it } from 'vitest'
import {
  DEFAULT_WORKSPACE_RETENTION,
  KEEP_FOREVER,
  MASS_DELETION_SHARE,
  WORKSPACE_RETENTION_KINDS,
  isoDay,
  normalizeWorkspaceRetention,
  describeRetentionRun,
  planWorkspaceRetentionRun,
  retentionRunRecord,
  workspaceRetentionCutoffMs,
  shorteningNotices,
  type RetentionRunItem,
  type RetentionSettings,
  type WorkspaceRetentionKind,
} from '../src/retention/settings'

/** A fixed clock: every period below is measured from here, never from the wall clock. */
const NOW = Date.UTC(2026, 11, 2, 0, 0, 0)
const DAY = 86_400_000
const daysAgo = (n: number): number => NOW - n * DAY

const settings = (over: Partial<RetentionSettings> = {}): RetentionSettings => ({
  ...DEFAULT_WORKSPACE_RETENTION,
  ...over,
})

const item = (
  id: number,
  kind: WorkspaceRetentionKind,
  lastAtMs: number,
  pinned?: RetentionRunItem['pinned'],
): RetentionRunItem => ({ id, kind, lastAtMs, pinned })

const run = (kind: WorkspaceRetentionKind, plan: ReturnType<typeof planWorkspaceRetentionRun>) =>
  plan.kinds.find((k) => k.kind === kind)!

describe('workspace retention settings', () => {
  it('gives every kind a period, so no kind is unanswered by default', () => {
    expect(Object.keys(DEFAULT_WORKSPACE_RETENTION).sort()).toEqual(
      [...WORKSPACE_RETENTION_KINDS].sort(),
    )
    for (const kind of WORKSPACE_RETENTION_KINDS) {
      const period = DEFAULT_WORKSPACE_RETENTION[kind]
      expect(period === KEEP_FOREVER || period >= 1).toBe(true)
    }
    expect(normalizeWorkspaceRetention(DEFAULT_WORKSPACE_RETENTION)).toEqual({
      ok: true,
      settings: DEFAULT_WORKSPACE_RETENTION,
    })
  })

  it('treats a missing or null period as a configuration error, not as keep-forever', () => {
    const missing = normalizeWorkspaceRetention({ version_history: 90 })
    expect(missing.ok).toBe(false)
    if (missing.ok) throw new Error('expected problems')
    expect(missing.problems.map((p) => p.kind)).not.toContain('version_history')
    expect(missing.problems.map((p) => p.kind)).toContain('audit_entries')
    expect(missing.problems.every((p) => p.problem === 'missing')).toBe(true)

    const nulled = normalizeWorkspaceRetention({
      ...DEFAULT_WORKSPACE_RETENTION,
      export_archives: null,
    })
    expect(nulled.ok).toBe(false)
    if (nulled.ok) throw new Error('expected problems')
    expect(nulled.problems).toEqual([
      expect.objectContaining({ kind: 'export_archives', problem: 'missing' }),
    ])

    const forever = normalizeWorkspaceRetention({
      ...DEFAULT_WORKSPACE_RETENTION,
      export_archives: KEEP_FOREVER,
    })
    expect(forever).toEqual({
      ok: true,
      settings: { ...DEFAULT_WORKSPACE_RETENTION, export_archives: KEEP_FOREVER },
    })
  })

  it('refuses a period that is not a whole number of days in range', () => {
    for (const bad of [0, -1, 1.5, '30', Number.NaN, 5000]) {
      const result = normalizeWorkspaceRetention({
        ...DEFAULT_WORKSPACE_RETENTION,
        deleted_pages: bad,
      })
      expect(result.ok, `value ${String(bad)}`).toBe(false)
      if (result.ok) continue
      expect(result.problems).toEqual([
        expect.objectContaining({ kind: 'deleted_pages', problem: 'not-a-period' }),
      ])
    }
  })
})

describe('what one retention run does', () => {
  it('removes past the period, keeps inside it, and keeps a pinned row whatever its age', () => {
    const items: RetentionRunItem[] = [
      item(1, 'version_history', daysAgo(100)),
      item(2, 'version_history', daysAgo(90)), // exactly on the cutoff: past its period
      item(3, 'version_history', daysAgo(89)),
      item(4, 'version_history', daysAgo(400), 'current-version'),
      item(5, 'export_archives', daysAgo(4000), 'member-content'),
    ]
    // share: 1 keeps the pause guard out of this fixture; the guard has its own test below.
    const plan = planWorkspaceRetentionRun({ settings: settings(), items, nowMs: NOW, share: 1 })
    const history = run('version_history', plan)
    expect(history.removedIds).toEqual([1, 2])
    expect(history.removedCount).toBe(2)
    expect(history.oldestRemovedMs).toBe(daysAgo(100))
    expect(history.newestRemovedMs).toBe(daysAgo(90))
    expect(history.keptPinned).toBe(1)
    expect(history.keptInPeriod).toBe(1)

    // export_archives default is 7 days; the only row is pinned, so nothing goes.
    const archives = run('export_archives', plan)
    expect(archives.removedIds).toEqual([])
    expect(archives.keptPinned).toBe(1)
    expect(plan.removedTotal).toBe(2)
  })

  it('removes nothing for a kind set to keep-forever', () => {
    const items = [item(1, 'notification_logs', daysAgo(5000))]
    const plan = planWorkspaceRetentionRun({
      settings: settings({ notification_logs: KEEP_FOREVER }),
      items,
      nowMs: NOW,
    })
    const logs = run('notification_logs', plan)
    expect(logs.removedIds).toEqual([])
    expect(logs.keptInPeriod).toBe(1)
    expect(workspaceRetentionCutoffMs(KEEP_FOREVER, NOW)).toBeNull()
  })

  it('pauses a kind whose pass would delete more than the stated share', () => {
    // notification_logs default 180 days. 100 rows, 40 of them past it: 40% > 25%.
    const items: RetentionRunItem[] = []
    for (let i = 1; i <= 40; i += 1) items.push(item(i, 'notification_logs', daysAgo(200 + i)))
    for (let i = 41; i <= 100; i += 1) items.push(item(i, 'notification_logs', daysAgo(i)))
    // audit_entries default 365 days: 1 of 10 past it, under the share, so it proceeds.
    items.push(item(101, 'audit_entries', daysAgo(400)))
    for (let i = 102; i <= 110; i += 1) items.push(item(i, 'audit_entries', daysAgo(i)))

    const plan = planWorkspaceRetentionRun({ settings: settings(), items, nowMs: NOW })
    const logs = run('notification_logs', plan)
    expect(logs.paused).toEqual({ eligible: 40, total: 100, share: MASS_DELETION_SHARE })
    expect(logs.removedIds).toEqual([])
    expect(plan.pausedKinds).toEqual(['notification_logs'])
    expect(run('audit_entries', plan).removedIds).toEqual([101])
    expect(plan.removedTotal).toBe(1)
  })

  it('takes one batch per kind and leaves the rest for the next run', () => {
    const items: RetentionRunItem[] = []
    for (let i = 1; i <= 10; i += 1) items.push(item(i, 'deleted_pages', daysAgo(40 + i)))
    const plan = planWorkspaceRetentionRun({
      settings: settings(),
      items,
      nowMs: NOW,
      batchSize: 4,
      share: 1,
    })
    const pages = run('deleted_pages', plan)
    expect(pages.removedIds).toEqual([10, 9, 8, 7]) // oldest first
    expect(pages.removedCount).toBe(4)
    expect(pages.oldestRemovedMs).toBe(daysAgo(50))
    expect(pages.newestRemovedMs).toBe(daysAgo(47))
    expect(pages.keptInPeriod).toBe(6)
  })

  it('records nothing for a kind that holds no rows', () => {
    const plan = planWorkspaceRetentionRun({ settings: settings(), items: [], nowMs: NOW })
    expect(plan.kinds).toHaveLength(WORKSPACE_RETENTION_KINDS.length)
    expect(plan.removedTotal).toBe(0)
    expect(plan.pausedKinds).toEqual([])
    for (const kind of plan.kinds) expect(kind.removedCount).toBe(0)
  })
})

describe('the confirmation a shorter period needs', () => {
  it('names how many items go and how old the oldest is', () => {
    const items = [
      item(1, 'version_history', daysAgo(200)),
      item(2, 'version_history', daysAgo(120)),
      item(3, 'version_history', daysAgo(10)),
    ]
    const notices = shorteningNotices(
      settings({ version_history: 365 }),
      settings({ version_history: 30 }),
      items,
      NOW,
    )
    expect(notices).toHaveLength(1)
    expect(notices[0].kind).toBe('version_history')
    expect(notices[0].willDelete).toBe(2)
    expect(notices[0].oldestMs).toBe(daysAgo(200))
    expect(notices[0].sentence).toContain('2 items')
    expect(notices[0].sentence).toContain(isoDay(daysAgo(200)))
    expect(notices[0].sentence).toContain('30 days')
  })

  it('says nothing when a period lengthens or stays the same', () => {
    const items = [item(1, 'version_history', daysAgo(200))]
    expect(
      shorteningNotices(
        settings({ version_history: 30 }),
        settings({ version_history: 365 }),
        items,
        NOW,
      ),
    ).toEqual([])
    expect(
      shorteningNotices(
        settings({ version_history: 30 }),
        settings({ version_history: 30 }),
        items,
        NOW,
      ),
    ).toEqual([])
    // A number to keep-forever keeps more, so it is not a shortening.
    expect(
      shorteningNotices(
        settings({ version_history: 30 }),
        settings({ version_history: KEEP_FOREVER }),
        items,
        NOW,
      ),
    ).toEqual([])
  })

  it('counts keep-forever to a number as a shortening and says nothing is past it yet', () => {
    const notices = shorteningNotices(
      settings({ export_archives: KEEP_FOREVER }),
      settings({ export_archives: 7 }),
      [item(1, 'export_archives', daysAgo(1))],
      NOW,
    )
    expect(notices).toHaveLength(1)
    expect(notices[0].from).toBe(KEEP_FOREVER)
    expect(notices[0].willDelete).toBe(0)
    expect(notices[0].sentence).toContain('nothing it holds is past the new period yet')
  })
})

describe('the record a run leaves behind', () => {
  it('reports the count per kind, the oldest and newest removed, and which kinds paused', () => {
    const items: RetentionRunItem[] = [
      item(1, 'version_history', daysAgo(120)),
      item(2, 'version_history', daysAgo(200)),
      item(3, 'version_history', daysAgo(5)),
    ]
    const plan = planWorkspaceRetentionRun({ settings: settings(), items, nowMs: NOW, share: 1 })
    const record = retentionRunRecord(plan, NOW)
    expect(record.ranAtMs).toBe(NOW)
    expect(record.removedTotal).toBe(2)
    const history = record.kinds.find((k) => k.kind === 'version_history')!
    expect(history.removedCount).toBe(2)
    expect(history.oldestRemovedMs).toBe(daysAgo(200))
    expect(history.newestRemovedMs).toBe(daysAgo(120))
    expect(history.paused).toBe(false)
    expect(record.pausedKinds).toEqual([])
  })

  it('records a paused kind with how many rows it would have removed', () => {
    const items: RetentionRunItem[] = []
    for (let i = 1; i <= 20; i += 1) items.push(item(i, 'notification_logs', daysAgo(200 + i)))
    const plan = planWorkspaceRetentionRun({ settings: settings(), items, nowMs: NOW })
    const record = retentionRunRecord(plan, NOW)
    const logs = record.kinds.find((k) => k.kind === 'notification_logs')!
    expect(logs.paused).toBe(true)
    expect(logs.removedCount).toBe(0)
    expect(logs.pausedEligible).toBe(20)
    expect(record.pausedKinds).toEqual(['notification_logs'])
  })

  it('says what happened in one sentence, including the quiet case', () => {
    const busy = retentionRunRecord(
      planWorkspaceRetentionRun({
        settings: settings(),
        items: [item(1, 'version_history', daysAgo(200))],
        nowMs: NOW,
        share: 1,
      }),
      NOW,
    )
    expect(describeRetentionRun(busy)).toBe(
      `The run on ${isoDay(NOW)} removed 1 item, the oldest from ${isoDay(daysAgo(200))}.`,
    )
    const quiet = retentionRunRecord(
      planWorkspaceRetentionRun({ settings: settings(), items: [], nowMs: NOW }),
      NOW,
    )
    expect(describeRetentionRun(quiet)).toBe(
      `The run on ${isoDay(NOW)} removed nothing; every kind is inside its period.`,
    )
  })
})
