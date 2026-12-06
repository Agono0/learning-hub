/**
 * Lane L7: a retry row is claimed before the work, so a sweep that overlaps another (or a restart
 * after a crash) does not replay it.
 *
 * The interleaving is forced rather than hoped for: the second sweep starts from inside the first
 * sweep's own executor or sender, while the first is parked on its `await` and the row is still
 * due. On the code before the claim, both sweeps run the row.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RunGuard, type PlannedAction } from '@learning-hub/core/automations'
import * as auto from '../src/repos/automations'
import * as hooks from '../src/repos/webhooks'
import { dispatchEvent, noRunQuota, retryDueRuns } from '../src/automation-engine'
import { publishEvent, retryDeliveries, type Sender } from '../src/webhook-delivery'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'l7c-')), 'db.sqlite') })
}

const draft = () => ({
  name: 'R',
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: 'Done' } }],
})

/** A run left in `retrying` by a transient failure, due again at `now + 61s`. */
async function retryingRun(db: Awaited<ReturnType<typeof setup>>) {
  const rule = auto.createRule({ workspaceId: 'w', ownerId: 'u', draft: draft() }, db)
  auto.setEnabled(rule.id, true, db)
  const failing = async () => ({ ok: false, error: { status: 503, message: 'down' } })
  await dispatchEvent(
    { type: 'quest.completed', workspaceId: 'w', sourceId: 'e1', payload: {} },
    {
      runQuota: noRunQuota,
      executor: failing,
      guard: new RunGuard(),
      now: 1000,
      random: () => 0.5,
    },
    db,
  )
  const run = auto.listRuns(rule.id, 1, db)[0]!
  expect(run.status).toBe('retrying')
  return run
}

/** A delivery left in `retrying` by a 500, due again later. */
async function retryingDelivery(db: Awaited<ReturnType<typeof setup>>) {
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
  return hooks.dueDeliveries(40_000, db)[0]!
}

describe('the automation run retry claims before it executes', () => {
  it('a sweep that starts while a run is mid-execution replays nothing', async () => {
    const db = await setup()
    await retryingRun(db)
    const o = { runQuota: noRunQuota, now: 1000 + 61_000, random: () => 0.5, guard: new RunGuard() }
    const replayed: PlannedAction[] = []
    let overlapping: number | null = null
    const spy = async (a: PlannedAction) => {
      if (overlapping === null) {
        // The run is still due here: `finishRun` has not run yet, which is the whole window.
        overlapping = await retryDueRuns({ ...o, executor: spy }, db)
      }
      replayed.push(a)
      return { ok: true }
    }
    const first = await retryDueRuns({ ...o, executor: spy }, db)
    expect(first).toBe(1)
    expect(overlapping).toBe(0)
    // The action ran once. On the code before the claim this is 2, and the automation has done
    // its remaining work twice.
    expect(replayed).toHaveLength(1)
  })

  it('two claims on the same due run, one winner', async () => {
    const db = await setup()
    const run = await retryingRun(db)
    expect(auto.claimDueRun(run.id, 1000 + 61_000, db)).toBe(true)
    expect(auto.claimDueRun(run.id, 1000 + 61_000, db)).toBe(false)
  })

  it('a claimed run is due again when its lease ends', async () => {
    const db = await setup()
    const run = await retryingRun(db)
    expect(auto.claimDueRun(run.id, 1000 + 61_000, db)).toBe(true)
    // A crash after the claim leaves the row leased, not lost: the next lease window picks it up.
    expect(auto.dueRetries(1000 + 61_000, db)).toHaveLength(0)
    expect(auto.dueRetries(1000 + 61_000 + auto.RUN_CLAIM_LEASE_MS, db)).toHaveLength(1)
  })
})

describe('the webhook retry claims before it sends', () => {
  it('a worker that read the due list before another sweep finished sends nothing', async () => {
    const db = await setup()
    const stale = await retryingDelivery(db)
    const calls: number[] = []
    const good: Sender = async () => (calls.push(1), { status: 200 })
    expect(await retryDeliveries({ send: good, now: 40_000, random: () => 0.5 }, db)).toEqual({
      attempted: 1,
      dropped: 0,
    })
    // The second worker's claim, made on the row it read before the first sweep ran.
    expect(hooks.claimDueDelivery(stale.id, 40_000, db)).toBe(false)
    expect(calls).toHaveLength(1)
  })

  it('two claims on the same due delivery, one winner', async () => {
    const db = await setup()
    const due = await retryingDelivery(db)
    expect(hooks.claimDueDelivery(due.id, 40_000, db)).toBe(true)
    expect(hooks.claimDueDelivery(due.id, 40_000, db)).toBe(false)
  })
})
