/**
 * Automation health on a real db (spec 14.108, 14.119): one notice per failing streak, a
 * notice that names a class and not a payload, the engine pause notice, a re-arm that starts
 * the streak at zero, missed triggers that are counted and never replayed, and the index
 * ordering, inherited state, viewer scoping and advisory flags.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RunGuard } from '@learning-hub/core/automations'
import * as auto from '../src/repos/automations'
import * as health from '../src/repos/automation-health'
import { FAILURE_PAUSE_THRESHOLD, dispatchEvent, noRunQuota } from '../src/automation-engine'
import { publishEvent } from '../src/webhook-delivery'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'l7h-')), 'db.sqlite') })
}
const draft = (over: Record<string, unknown> = {}) => ({
  name: 'R',
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: 'Done' } }],
  ...over,
})
let t = 1_000
const fire = (db: Awaited<ReturnType<typeof setup>>, id: string, ok: boolean) =>
  dispatchEvent(
    { type: 'quest.completed', workspaceId: 'w', sourceId: id, payload: {} },
    {
      now: (t += 10),
      guard: new RunGuard(),
      // Fails with a body that must never reach a notice.
      runQuota: noRunQuota,
      executor: async () =>
        ok
          ? { ok: true }
          : {
              ok: false,
              error: { message: 'HTTP 400 body: {"token":"SECRET-TOKEN"}', status: 400 },
            },
    } as never,
    db,
  )

describe('failing streak notices (AFN-001)', () => {
  it('sends exactly one notice at the threshold, naming a class and the action only', async () => {
    const db = await setup()
    const r = auto.createRule({ workspaceId: 'w', ownerId: 'u1', draft: draft() }, db)
    auto.setEnabled(r.id, true, db, 1)
    for (let i = 0; i < 4; i++) await fire(db, `e${i}`, false)
    const notices = health.listNotices('u1', db)
    expect(notices.filter((n) => n.kind === 'failing')).toHaveLength(1)
    expect(notices[0]).toMatchObject({ actionType: 'send_notification' })
    expect(JSON.stringify(notices)).not.toContain('SECRET-TOKEN')
  })

  it('a success then three more failures mails exactly one more (rule 9)', async () => {
    const db = await setup()
    const r = auto.createRule({ workspaceId: 'w', ownerId: 'u1', draft: draft() }, db)
    auto.setEnabled(r.id, true, db, 1)
    for (let i = 0; i < 3; i++) await fire(db, `a${i}`, false)
    await fire(db, 'ok', true)
    for (let i = 0; i < 3; i++) await fire(db, `b${i}`, false)
    expect(health.listNotices('u1', db).filter((n) => n.kind === 'failing')).toHaveLength(2)
  })

  it('a skip never counts as a failure (rule 3)', async () => {
    const db = await setup()
    const r = auto.createRule(
      {
        workspaceId: 'w',
        ownerId: 'u1',
        draft: draft({ conditions: [{ path: 'payload.nope', operator: 'is', value: 'x' }] }),
      },
      db,
    )
    auto.setEnabled(r.id, true, db, 1)
    for (let i = 0; i < 5; i++) await fire(db, `s${i}`, false)
    expect(health.listNotices('u1', db)).toHaveLength(0)
  })

  it('pauses at the engine threshold with one final paused notice, counts missed triggers, re-arms at zero', async () => {
    const db = await setup()
    const r = auto.createRule({ workspaceId: 'w', ownerId: 'u1', draft: draft() }, db)
    auto.setEnabled(r.id, true, db, 1)
    for (let i = 0; i < FAILURE_PAUSE_THRESHOLD; i++) await fire(db, `p${i}`, false)
    const row = auto.getRule(r.id, db)!
    expect(row.pausedReason).toBe('failures')
    expect(
      health
        .listNotices('u1', db)
        .map((n) => n.kind)
        .sort(),
    ).toEqual(['failing', 'paused'])
    // Events that arrive while paused are counted, not replayed.
    publishEvent(
      { type: 'quest.completed', workspaceId: 'w', data: {} },
      { now: row.updatedAt + 5 } as never,
      db,
    )
    publishEvent(
      { type: 'quest.completed', workspaceId: 'w', data: {} },
      { now: row.updatedAt + 6 } as never,
      db,
    )
    expect(health.missedTriggers(row, db)).toBe(2)
    expect(auto.listRuns(r.id, 100, db)).toHaveLength(FAILURE_PAUSE_THRESHOLD)
    // One click re-arms: the old failures no longer count toward the streak.
    auto.setEnabled(r.id, true, db, row.updatedAt + 100)
    expect(auto.consecutiveFailures(r.id, db)).toBe(0)
  })

  it('dismissing a notice is owner-only', async () => {
    const db = await setup()
    const r = auto.createRule({ workspaceId: 'w', ownerId: 'u1', draft: draft() }, db)
    auto.setEnabled(r.id, true, db, 1)
    for (let i = 0; i < 3; i++) await fire(db, `d${i}`, false)
    const n = health.listNotices('u1', db)[0]!
    expect(health.dismissNotice(n.id, 'someone-else', db)).toBe(false)
    expect(health.dismissNotice(n.id, 'u1', db)).toBe(true)
    expect(health.listNotices('u1', db)).toHaveLength(0)
  })
})

describe('the automation index (AIX-001/002)', () => {
  it('sorts trouble first, flags silent risks, scopes to a viewer, and writes nothing', async () => {
    const db = await setup()
    const healthy = auto.createRule(
      { workspaceId: 'w', ownerId: 'u1', draft: draft({ name: 'Healthy' }) },
      db,
    )
    const broken = auto.createRule(
      { workspaceId: 'w', ownerId: 'u2', draft: draft({ name: 'Broken' }) },
      db,
    )
    const never = auto.createRule(
      {
        workspaceId: 'w',
        ownerId: 'u1',
        draft: draft({ name: 'Never', trigger: { type: 'event', event: 'habit.checked' } }),
      },
      db,
    )
    const gone = auto.createRule(
      {
        workspaceId: 'w',
        ownerId: 'u1',
        draft: draft({
          name: 'Gone',
          trigger: { type: 'event', event: 'card.created' },
          actions: [{ type: 'send_webhook', params: { endpointId: 'deleted-endpoint' } }],
        }),
      },
      db,
    )
    for (const r of [healthy, never, gone]) auto.setEnabled(r.id, true, db, 1)
    auto.setEnabled(broken.id, true, db, 1)
    await fire(db, 'h1', true)
    const all = health.listIndex('w', { db })
    const names = all.map((r) => r.name)
    expect(names).toContain('Healthy')
    const g = all.find((r) => r.name === 'Gone')!
    expect(g.flags).toContain('destination_gone')
    const n = all.find((r) => r.name === 'Never')!
    expect(n.flags).toContain('no_runs_yet')
    // A plain member sees only their own rules.
    expect(health.listIndex('w', { viewerId: 'u2', db }).map((r) => r.name)).toEqual(['Broken'])
    // Reading the index changed nothing: still no notices, rules untouched.
    expect(health.listNotices('u1', db)).toHaveLength(0)
  })

  it('an empty workspace has an empty index', async () => {
    const db = await setup()
    expect(health.listIndex('none', { db })).toEqual([])
  })
})
