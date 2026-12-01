/** Lane L7: export bundles, expiry, rotation, pins and the schedule hook on a real db (15.84). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { unzipSync } from 'fflate'
import {
  BUNDLE_LIST_LIMIT,
  BUNDLE_TTL_MS,
  MAX_PINNED_BUNDLES,
} from '@learning-hub/core/admin-export'
import * as bundles from '../src/repos/export-bundles'
import { workspaceMembers } from '../src/schema'

/** A real workspace through the store: an owner and one ordinary member. */
async function setup() {
  const { initDb, createWorkspace } = await import('../src/index')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'l7b-')), 'db.sqlite') })
  const made = createWorkspace(
    {
      name: 'Team',
      slug: 'team',
      creatorId: 'u-owner',
      creatorEmail: 'owner@team.test',
      creatorLanguage: 'en',
    },
    { db, now: '2026-01-01T00:00:00.000Z' },
  )
  const owner = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.workspaceId === made.workspaceId)!
  db.insert(workspaceMembers)
    .values({
      id: 'member',
      workspaceId: made.workspaceId,
      email: 'm@team.test',
      displayName: 'Member',
      role: 'editor',
      state: 'active',
      joinedAt: '2026-02-01T00:00:00.000Z',
    })
    .run()
  return { db, W: made.workspaceId, OWNER: owner.id }
}
const NOW = Date.parse('2026-12-01T10:00:00Z')

describe('createBundle', () => {
  it('builds roster, audit log and manifest, and refuses a non-owner', async () => {
    const { db, W, OWNER } = await setup()
    const b = bundles.createBundle(W, OWNER, { now: NOW }, db)
    expect(b.kind).toBe('manual')
    const { bytes } = bundles.getBundleBytes(W, OWNER, b.id, NOW, db)
    expect(Object.keys(unzipSync(bytes)).sort()).toEqual([
      'audit-log.csv',
      'manifest.json',
      'members.csv',
    ])
    expect(() => bundles.createBundle(W, 'member', { now: NOW }, db)).toThrow(/owner/i)
    expect(() => bundles.listBundles(W, 'member', NOW, db)).toThrow(/owner/i)
  })

  it('expires the bytes but keeps the record, pinned or not', async () => {
    const { db, W, OWNER } = await setup()
    const a = bundles.createBundle(W, OWNER, { now: NOW }, db)
    bundles.setPinned(W, OWNER, a.id, true, db)
    const later = NOW + BUNDLE_TTL_MS + 1
    const list = bundles.listBundles(W, OWNER, later, db)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ available: false, pinned: true })
    expect(() => bundles.getBundleBytes(W, OWNER, a.id, later, db)).toThrow(/expired/i)
  })

  it('rotates past the limit, but a pin survives', async () => {
    const { db, W, OWNER } = await setup()
    const first = bundles.createBundle(W, OWNER, { now: NOW }, db)
    bundles.setPinned(W, OWNER, first.id, true, db)
    for (let i = 1; i <= BUNDLE_LIST_LIMIT + 2; i++)
      bundles.createBundle(W, OWNER, { now: NOW + i * 1000 }, db)
    const list = bundles.listBundles(W, OWNER, NOW + 60_000, db)
    expect(list.filter((b) => !b.pinned)).toHaveLength(BUNDLE_LIST_LIMIT)
    expect(list.some((b) => b.id === first.id)).toBe(true)
  })

  it('caps pins and unpins in one step', async () => {
    const { db, W, OWNER } = await setup()
    const ids = Array.from(
      { length: MAX_PINNED_BUNDLES + 1 },
      (_, i) => bundles.createBundle(W, OWNER, { now: NOW + i }, db).id,
    )
    for (const id of ids.slice(0, MAX_PINNED_BUNDLES)) bundles.setPinned(W, OWNER, id, true, db)
    expect(() => bundles.setPinned(W, OWNER, ids[MAX_PINNED_BUNDLES]!, true, db)).toThrow(/pin/i)
    bundles.setPinned(W, OWNER, ids[0]!, false, db)
    expect(bundles.setPinned(W, OWNER, ids[MAX_PINNED_BUNDLES]!, true, db).pinned).toBe(true)
  })
})

describe('the schedule', () => {
  const spec = { cadence: 'weekly', weekday: 1, hour: 3, timeZone: 'UTC' } as const
  // Monday 2026-12-07 03:00 UTC is the first slot after NOW (a Tuesday).
  const SLOT = Date.parse('2026-12-07T03:00:00Z')

  it('runs a due slot through the same path, marks it scheduled and records the run', async () => {
    const { db, W, OWNER } = await setup()
    bundles.setSchedule(W, OWNER, spec, NOW, db)
    expect(bundles.tickExportSchedules(SLOT - 1000, db)).toEqual({ ok: 0, failed: 0 })
    expect(bundles.tickExportSchedules(SLOT + 60_000, db)).toEqual({ ok: 1, failed: 0 })
    // The same slot never runs twice.
    expect(bundles.tickExportSchedules(SLOT + 120_000, db)).toEqual({ ok: 0, failed: 0 })
    const list = bundles.listBundles(W, OWNER, SLOT + 120_000, db)
    expect(list).toHaveLength(1)
    expect(list[0]!.kind).toBe('scheduled')
    expect(bundles.listScheduleRuns(W, OWNER, 20, db)[0]).toMatchObject({
      status: 'ok',
      attempts: 1,
    })
  })

  it('retries once, records the failure with a reason class, and pauses after two failed runs', async () => {
    const { db, W, OWNER } = await setup()
    bundles.setSchedule(W, OWNER, spec, NOW, db)
    let calls = 0
    const boom = (() => {
      calls += 1
      throw new Error('disk full with secret data')
    }) as unknown as typeof bundles.createBundle
    expect(bundles.tickExportSchedules(SLOT + 60_000, db, boom)).toEqual({ ok: 0, failed: 1 })
    expect(calls).toBe(2)
    let s = bundles.getSchedule(W, OWNER, SLOT, db)!
    expect(s.pausedReason).toBeNull()
    const slot2 = SLOT + 7 * 86_400_000
    expect(bundles.tickExportSchedules(slot2 + 60_000, db, boom)).toEqual({ ok: 0, failed: 1 })
    s = bundles.getSchedule(W, OWNER, slot2, db)!
    expect(s.pausedReason).toBe('internal')
    expect(s.nextRunAt).toBeNull()
    const runs = bundles.listScheduleRuns(W, OWNER, 20, db)
    expect(runs.map((r) => r.status)).toEqual(['failed', 'failed'])
    // Only a class, never the message.
    expect(JSON.stringify(runs)).not.toContain('secret')
    // A paused schedule stays quiet.
    expect(bundles.tickExportSchedules(slot2 + 7 * 86_400_000 + 60_000, db)).toEqual({
      ok: 0,
      failed: 0,
    })
  })

  it('a success clears the failed streak', async () => {
    const { db, W, OWNER } = await setup()
    bundles.setSchedule(W, OWNER, spec, NOW, db)
    const boom = (() => {
      throw new Error('x')
    }) as unknown as typeof bundles.createBundle
    bundles.tickExportSchedules(SLOT + 60_000, db, boom)
    const slot2 = SLOT + 7 * 86_400_000
    bundles.tickExportSchedules(slot2 + 60_000, db)
    expect(bundles.getSchedule(W, OWNER, slot2, db)!.consecutiveFailedRuns).toBe(0)
  })

  it('re-enabling starts a fresh cadence from now, with no catch-up run', async () => {
    const { db, W, OWNER } = await setup()
    bundles.setSchedule(W, OWNER, spec, NOW, db)
    expect(bundles.clearSchedule(W, OWNER, NOW + 1000, db)).toBe(true)
    expect(bundles.tickExportSchedules(SLOT + 60_000, db)).toEqual({ ok: 0, failed: 0 })
    const month = NOW + 30 * 86_400_000
    bundles.setSchedule(W, OWNER, spec, month, db)
    expect(bundles.tickExportSchedules(month + 60_000, db)).toEqual({ ok: 0, failed: 0 })
  })

  it('is one schedule per workspace and owner only', async () => {
    const { db, W, OWNER } = await setup()
    bundles.setSchedule(W, OWNER, spec, NOW, db)
    bundles.setSchedule(W, OWNER, { ...spec, weekday: 2 }, NOW, db)
    expect(bundles.getSchedule(W, OWNER, NOW, db)!.weekday).toBe(2)
    expect(() => bundles.setSchedule(W, 'member', spec, NOW, db)).toThrow(/owner/i)
    expect(() => bundles.setSchedule(W, OWNER, { ...spec, hour: 30 }, NOW, db)).toThrow()
  })
})
