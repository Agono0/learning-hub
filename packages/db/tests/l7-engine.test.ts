/** Lane L7: the automation dispatcher and the webhook delivery worker, end to end on a real db. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RunGuard, type PlannedAction } from '@learning-hub/core/automations'
import { verifyDelivery } from '@learning-hub/core/webhooks'
import * as auto from '../src/repos/automations'
import * as hooks from '../src/repos/webhooks'
import {
  FAILURE_PAUSE_THRESHOLD,
  dispatchEvent,
  dispatchFormSubmission,
  retryDueRuns,
  runManually,
  tickSchedules,
  noRunQuota,
} from '../src/automation-engine'
import { publishEvent, retryDeliveries, sendTest, type Sender } from '../src/webhook-delivery'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'l7e-')), 'db.sqlite') })
}
const draft = (over: Record<string, unknown> = {}) => ({
  name: 'R',
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [{ path: 'payload.questId', operator: 'is', value: 'daily' }],
  actions: [{ type: 'send_notification', params: { title: 'Done {{payload.questId}}' } }],
  ...over,
})
const ev = (id: string, questId = 'daily') => ({
  type: 'quest.completed',
  workspaceId: 'w',
  sourceId: id,
  payload: { questId },
})

describe('dispatcher', () => {
  it('runs a matching rule once, renders params, ignores replays and other workspaces', async () => {
    const db = await setup()
    const r = auto.createRule({ workspaceId: 'w', ownerId: 'u', draft: draft() }, db)
    auto.setEnabled(r.id, true, db)
    const seen: PlannedAction[] = []
    const executor = async (a: PlannedAction) => (seen.push(a), { ok: true })
    const o = { executor, runQuota: noRunQuota, guard: new RunGuard() }
    expect(await dispatchEvent(ev('e1'), o, db)).toMatchObject({ ran: 1 })
    expect(seen[0]!.params['title']).toBe('Done daily')
    expect(await dispatchEvent(ev('e1'), o, db)).toMatchObject({ ran: 0, skipped: 1 })
    expect(await dispatchEvent(ev('e2', 'weekly'), o, db)).toMatchObject({ skipped: 1 })
    expect(await dispatchEvent({ ...ev('e3'), workspaceId: 'other' }, o, db)).toEqual({
      ran: 0,
      skipped: 0,
      refused: 0,
      dropped: 0,
      failed: 0,
    })
    expect(
      auto
        .listRuns(r.id, 10, db)
        .map((x) => x.status)
        .sort(),
    ).toEqual(['skipped', 'success'])
  })
  it('fires a rule in workspace w2 on a w2 event and not on a local one (A5)', async () => {
    const db = await setup()
    const r2 = auto.createRule({ workspaceId: 'w2', ownerId: 'u', draft: draft() }, db)
    auto.setEnabled(r2.id, true, db)
    const o = { executor: async () => ({ ok: true }), runQuota: noRunQuota, guard: new RunGuard() }
    expect(await dispatchEvent({ ...ev('a'), workspaceId: 'w2' }, o, db)).toMatchObject({ ran: 1 })
    expect(await dispatchEvent({ ...ev('b'), workspaceId: 'local' }, o, db)).toMatchObject({
      ran: 0,
    })
    expect(auto.listRuns(r2.id, 10, db)).toHaveLength(1)
  })
  it('fails loudly, not silently, when a single-workspace server holds a rule elsewhere (A5)', async () => {
    const db = await setup()
    const r2 = auto.createRule({ workspaceId: 'w2', ownerId: 'u', draft: draft() }, db)
    auto.setEnabled(r2.id, true, db)
    const o = {
      executor: async () => ({ ok: true }),
      runQuota: noRunQuota,
      guard: new RunGuard(),
      singleWorkspace: 'local',
    }
    await expect(dispatchEvent({ ...ev('c'), workspaceId: 'local' }, o, db)).rejects.toMatchObject({
      name: 'WorkspaceMismatchError',
      ruleWorkspaceId: 'w2',
    })
    expect(auto.listRuns(r2.id, 10, db)).toHaveLength(0)
  })
  it('pauses a rule that loops past the depth cap, naming the reason', async () => {
    const db = await setup()
    const r = auto.createRule({ workspaceId: 'w', ownerId: 'u', draft: draft() }, db)
    auto.setEnabled(r.id, true, db)
    const s = await dispatchEvent(
      { ...ev('deep'), depth: 6 },
      { runQuota: noRunQuota, executor: async () => ({ ok: true }), guard: new RunGuard() },
      db,
    )
    expect(s.refused).toBe(1)
    expect(auto.getRule(r.id, db)).toMatchObject({ enabled: false, pausedReason: 'depth' })
  })
  it('retries a transient failure with the rendered params and keeps the earlier step log', async () => {
    const db = await setup()
    const r = auto.createRule(
      {
        workspaceId: 'w',
        ownerId: 'u',
        draft: draft({
          actions: [
            { type: 'add_tag', params: { objectId: 'o', tag: 't' } },
            { type: 'send_notification', params: { title: 'Done {{payload.questId}}' } },
          ],
        }),
      },
      db,
    )
    auto.setEnabled(r.id, true, db)
    let calls = 0
    const flaky = async (a: PlannedAction) =>
      a.type === 'send_notification' && calls++ === 0
        ? { ok: false, error: { status: 503, message: 'down' } }
        : { ok: true }
    const o = {
      runQuota: noRunQuota,
      executor: flaky,
      guard: new RunGuard(),
      now: 1000,
      random: () => 0.5,
    }
    expect((await dispatchEvent(ev('e1'), o, db)).failed).toBe(1)
    const run = auto.listRuns(r.id, 1, db)[0]!
    expect(run.status).toBe('retrying')
    expect(await retryDueRuns({ ...o, now: 1000 }, db)).toBe(0)
    const replayed: PlannedAction[] = []
    const spy = async (a: PlannedAction) => (replayed.push(a), { ok: true })
    expect(
      await retryDueRuns({ ...o, runQuota: noRunQuota, executor: spy, now: 1000 + 61_000 }, db),
    ).toBe(1)
    expect(replayed).toHaveLength(1)
    expect(replayed[0]!.params['title']).toBe('Done daily')
    const done = auto.listRuns(r.id, 1, db)[0]!
    expect(done.status).toBe('success')
    expect((done.steps as { outcome: string }[]).map((s) => s.outcome)).toEqual(['ok', 'ok'])
  })
  it('pauses after the failure streak when auto-pause is on, not when it is off', async () => {
    const db = await setup()
    const mk = (autoPause: boolean) => {
      const r = auto.createRule({ workspaceId: 'w', ownerId: 'u', draft: draft({ autoPause }) }, db)
      auto.setEnabled(r.id, true, db, 0)
      return r
    }
    const on = mk(true)
    const off = mk(false)
    const bad = async () => ({ ok: false, error: { status: 400, message: 'bad' } })
    for (let i = 0; i < FAILURE_PAUSE_THRESHOLD; i++)
      await dispatchEvent(
        ev(`f${i}`),
        { runQuota: noRunQuota, executor: bad, guard: new RunGuard(), now: i },
        db,
      )
    expect(auto.getRule(on.id, db)?.pausedReason).toBe('failures')
    expect(auto.getRule(off.id, db)?.enabled).toBe(true)
  })
  it('schedule tick fires one catch-up run, never for the past, and manual rules run on demand', async () => {
    const db = await setup()
    const s = auto.createRule(
      {
        workspaceId: 'w',
        ownerId: 'u',
        draft: {
          ...draft(),
          trigger: { type: 'schedule', schedule: { every: 'day', at: '09:00', timeZone: 'UTC' } },
          conditions: [],
        },
        now: Date.UTC(2026, 0, 1, 10),
      },
      db,
    )
    auto.setEnabled(s.id, true, db, Date.UTC(2026, 0, 1, 10))
    const calls: string[] = []
    const o = {
      runQuota: noRunQuota,
      executor: async (a: PlannedAction) => (calls.push(a.type), { ok: true }),
      guard: new RunGuard(),
    }
    expect((await tickSchedules({ ...o, now: Date.UTC(2026, 0, 1, 11) }, db)).ran).toBe(0)
    expect((await tickSchedules({ ...o, now: Date.UTC(2026, 0, 5, 10) }, db)).ran).toBe(1)
    expect((await tickSchedules({ ...o, now: Date.UTC(2026, 0, 5, 11) }, db)).ran).toBe(0)
    const m = auto.createRule(
      {
        workspaceId: 'w',
        ownerId: 'u',
        draft: { ...draft(), trigger: { type: 'manual' }, conditions: [] },
      },
      db,
    )
    auto.setEnabled(m.id, true, db)
    expect((await runManually(m.id, {}, o, db))?.ran).toBe(1)
    expect(await runManually(s.id, {}, o, db)).toBeNull()
  })
})

describe('webhook delivery', () => {
  const ok: Sender = async () => ({ status: 200, durationMs: 5 })
  it('publishes, signs a verifiable delivery, and records it', async () => {
    const db = await setup()
    const { endpoint, secret } = hooks.createEndpoint(
      { workspaceId: 'w', url: 'https://hooks.example.com/in?x=1', events: ['goal.completed'] },
      db,
    )
    let seen: { url: string; headers: Record<string, string>; body: string } | undefined
    const r = await publishEvent(
      { workspaceId: 'w', type: 'goal.completed', data: { goalId: 1 } },
      { send: async (q) => ((seen = q), { status: 204 }), now: 5000 },
      db,
    )
    expect(r).toMatchObject({ delivered: 1, failed: 0 })
    const h = seen!.headers
    expect(JSON.stringify(h)).not.toContain(secret)
    expect(
      verifyDelivery({
        secrets: [secret],
        body: seen!.body,
        host: 'hooks.example.com',
        pathAndQuery: '/in?x=1',
        timestampHeader: h['x-lh-ts']!,
        signatureHeader: h['x-lh-sig']!,
        now: 5000,
      }),
    ).toEqual({ ok: true })
    expect(h['x-lh-event']).toBe(r.eventId)
    expect(hooks.listDeliveries(endpoint.id, 10, db)[0]).toMatchObject({
      status: 'succeeded',
      attempt: 1,
    })
    expect(
      await publishEvent({ workspaceId: 'w', type: 'habit.checked', data: {} }, { send: ok }, db),
    ).toMatchObject({ delivered: 0, failed: 0 })
  })
  it('retries a failure on the schedule and stops when the endpoint is disabled', async () => {
    const db = await setup()
    const { endpoint } = hooks.createEndpoint(
      { workspaceId: 'w', url: 'https://hooks.example.com/in', events: ['goal.completed'] },
      db,
    )
    const bad: Sender = async () => ({ status: 500 })
    await publishEvent(
      { workspaceId: 'w', type: 'goal.completed', data: {} },
      { send: bad, now: 0, random: () => 0.5 },
      db,
    )
    expect(hooks.listDeliveries(endpoint.id, 10, db)[0]).toMatchObject({
      status: 'retrying',
      attempt: 1,
    })
    expect(await retryDeliveries({ send: bad, now: 10_000, random: () => 0.5 }, db)).toEqual({
      attempted: 0,
      dropped: 0,
    })
    const calls: number[] = []
    const good: Sender = async () => (calls.push(1), { status: 200 })
    expect(await retryDeliveries({ send: good, now: 40_000, random: () => 0.5 }, db)).toEqual({
      attempted: 1,
      dropped: 0,
    })
    expect(calls).toHaveLength(1)
    const rows = hooks.listDeliveries(endpoint.id, 10, db)
    expect(rows.map((d) => d.status).sort()).toEqual(['failed', 'succeeded'])
    // A disabled endpoint's pending retry is dropped.
    await publishEvent(
      { workspaceId: 'w', type: 'goal.completed', data: {} },
      { send: bad, now: 100_000, random: () => 0.5 },
      db,
    )
    hooks.updateEndpoint(endpoint.id, 'w', { enabled: false }, db)
    expect((await retryDeliveries({ send: good, now: 200_000 }, db)).dropped).toBe(1)
  })
  it('refuses a URL that now fails the host policy at delivery time', async () => {
    const db = await setup()
    const { endpoint } = hooks.createEndpoint(
      { workspaceId: 'w', url: 'https://hooks.example.com/in', events: ['goal.completed'] },
      db,
    )
    // Simulate a stored URL that is no longer acceptable (an edited row or a changed policy).
    const { webhookEndpoints } = await import('../src/schema')
    const { eq } = await import('drizzle-orm')
    db.update(webhookEndpoints)
      .set({ url: 'https://10.0.0.1/x' })
      .where(eq(webhookEndpoints.id, endpoint.id))
      .run()
    let sent = 0
    const r = await publishEvent(
      { workspaceId: 'w', type: 'goal.completed', data: {} },
      { send: async () => (sent++, { status: 200 }) },
      db,
    )
    expect(sent).toBe(0)
    expect(r.failed).toBe(1)
  })
  it('auto-disables once and reports the endpoint; a test delivery never counts', async () => {
    const db = await setup()
    const { endpoint } = hooks.createEndpoint(
      { workspaceId: 'w', url: 'https://hooks.example.com/in', events: ['goal.completed'] },
      db,
    )
    hooks.updateEndpoint(endpoint.id, 'w', { failureThreshold: 2 }, db)
    const bad: Sender = async () => ({ status: 500 })
    expect(await sendTest(endpoint.id, 'w', { send: bad }, db)).toEqual({ ok: false })
    expect(hooks.getEndpoint(endpoint.id, 'w', db)?.failureCount).toBe(0)
    const a = await publishEvent(
      { workspaceId: 'w', type: 'goal.completed', data: {} },
      { send: bad },
      db,
    )
    const b = await publishEvent(
      { workspaceId: 'w', type: 'goal.completed', data: {} },
      { send: bad },
      db,
    )
    expect(a.disabled).toEqual([])
    expect(b.disabled).toEqual([endpoint.id])
    const c = await publishEvent(
      { workspaceId: 'w', type: 'goal.completed', data: {} },
      { send: bad },
      db,
    )
    expect(c).toMatchObject({ failed: 0, disabled: [] })
    expect(await sendTest('nope', 'w', { send: bad }, db)).toBeNull()
  })
})

describe('form submission dispatch (AUE-002 form trigger)', () => {
  const sub = (id: string) => ({
    formId: 'f1',
    workspaceId: 'w',
    submission: { id, createdAt: '2026-01-01T00:00:00Z', values: { name: 'Ada' } },
  })

  it('fires the form rule and a catch-all rule once per new response, scoped to the form', async () => {
    const db = await setup()
    const own = auto.createRule(
      {
        workspaceId: 'w',
        ownerId: 'u',
        draft: draft({
          trigger: { type: 'form_submitted', formId: 'f1' },
          conditions: [],
          actions: [{ type: 'send_notification', params: { title: 'Hi {{payload.name}}' } }],
        }),
      },
      db,
    )
    const all = auto.createRule(
      {
        workspaceId: 'w',
        ownerId: 'u',
        draft: draft({
          trigger: { type: 'form_submitted' },
          conditions: [],
          actions: [{ type: 'send_notification', params: { title: 'Any form' } }],
        }),
      },
      db,
    )
    const otherForm = auto.createRule(
      {
        workspaceId: 'w',
        ownerId: 'u',
        draft: draft({ trigger: { type: 'form_submitted', formId: 'f2' }, conditions: [] }),
      },
      db,
    )
    const disabled = auto.createRule(
      {
        workspaceId: 'w',
        ownerId: 'u',
        draft: draft({ trigger: { type: 'form_submitted', formId: 'f1' }, conditions: [] }),
      },
      db,
    )
    for (const r of [own, all, otherForm]) auto.setEnabled(r.id, true, db)

    const seen: PlannedAction[] = []
    const o = {
      runQuota: noRunQuota,
      executor: async (a: PlannedAction) => (seen.push(a), { ok: true }),
      guard: new RunGuard(),
    }
    expect(await dispatchFormSubmission(sub('s1'), o, db)).toMatchObject({ ran: 2 })
    // The response's answers are the payload the templates read (same shape as the backfill).
    expect(seen[0]!.params['title']).toBe('Hi Ada')
    // Same response again: idempotent, nothing fires twice.
    expect(await dispatchFormSubmission(sub('s1'), o, db)).toMatchObject({ ran: 0, skipped: 2 })
    // A new response fires again; the other form's rule and the disabled rule never ran.
    expect(await dispatchFormSubmission(sub('s2'), o, db)).toMatchObject({ ran: 2 })
    expect(auto.listRuns(otherForm.id, 10, db)).toHaveLength(0)
    expect(auto.listRuns(disabled.id, 10, db)).toHaveLength(0)
  })
})
