/**
 * Successive relearning API: the plan the studio holds, and the four actions it sends back.
 *
 * GET builds a fresh plan for one calibrated suite and hands the client a queue and an audit;
 * nothing is stored, so every POST carries the plan back and gets the updated plan in return.
 * These cases hold the handler's documented rules: the silent fallback to the distributed-systems
 * suite, the four actions, the 400 for a missing trial, the 404 for an item that is not in the
 * plan, and `audit` answering the audit alone. They drive the route shim at
 * `apps/web/app/api/practice/successive-relearning/route.ts`, which is the module the browser
 * calls, so a shim that stops re-exporting the handler fails here too.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sr-route-')), 'sr.db')

const NOW = new Date('2026-06-01T09:00:00.000Z')
const LATER = new Date(NOW.getTime() + 1000)
const PATH = 'http://localhost/api/practice/successive-relearning'

// The route answers JSON that this suite reads as data; the plan's own type lives in core and the
// point here is the wire shape, not a second copy of it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any

type Reply = { status: number; body: Json }

let route: typeof import('../app/api/practice/successive-relearning/route')

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  await import('@learning-hub/db')
  route = await import('../app/api/practice/successive-relearning/route')
})

afterAll(() => {
  vi.useRealTimers()
})

async function get(qs = ''): Promise<Reply> {
  const res = await route.GET(new Request(`${PATH}${qs}`))
  return { status: res.status, body: await res.json() }
}

async function post(json: unknown): Promise<Reply> {
  const res = await route.POST(
    new Request(PATH, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(json),
    }),
  )
  return { status: res.status, body: await res.json() }
}

/** The fresh plan the GET answers, which every POST below carries back. */
async function freshPlan(): Promise<Json> {
  return (await get()).body.plan
}

describe('GET builds a fresh plan for one suite', () => {
  it('returns the distributed-systems plan with no session history', async () => {
    const { status, body } = await get()
    expect(status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.plan.id).toBe('sr-plan-distributed_systems')
    expect(body.plan.currentSessionIndex).toBe(0)
    expect(body.plan.sessionHistory).toEqual([])
    expect(body.plan.scheduleDays).toEqual([1, 3, 7, 16, 35])
    expect(body.plan.targetCriterion).toBe(2)
    expect(body.plan.createdAt).toBe(NOW.toISOString())
    expect(body.plan.updatedAt).toBe(NOW.toISOString())
    expect(body.plan.items).toHaveLength(4)
  })

  it('carries every suite item through with its prompt, answer, cluster and cue', async () => {
    const { CALIBRATED_SUCCESSIVE_SUITES } =
      await import('@learning-hub/core/successive-relearning')
    const suite = CALIBRATED_SUCCESSIVE_SUITES.distributed_systems!
    const plan = await freshPlan()
    expect(plan.items.map((item: Json) => item.id)).toEqual(suite.items.map((item) => item.id))
    for (const item of plan.items) {
      const source = suite.items.find((candidate) => candidate.id === item.id)!
      expect(item.prompt).toBe(source.prompt)
      expect(item.targetAnswer).toBe(source.targetAnswer)
      expect(item.conceptCluster).toBe(source.conceptCluster)
      expect(item.mnemonicCue).toBe(source.mnemonicCue)
      expect(item.acquisitionCriterion).toBe(2)
      expect(item.sessionCriterionMet).toBe(false)
      expect(item.trialsInCurrentSession).toBe(0)
    }
  })

  it('falls back to the same plan for an unknown suiteId, not an error', async () => {
    const fallback = await get('?suiteId=no-such-suite')
    expect(fallback.status).toBe(200)
    expect(fallback.body).toEqual((await get()).body)
  })

  it('serves the other calibrated suite when one is named', async () => {
    const plan = (await get('?suiteId=biochemistry_metabolism')).body.plan
    expect(plan.id).toBe('sr-plan-biochemistry_metabolism')
    expect(plan.items[0].id).toBe('bio-01')
  })

  it('returns the queue and audit computed from the plan it returns', async () => {
    const { body } = await get()
    expect(body.queue.activeQueueItemIds).toEqual(body.plan.items.map((item: Json) => item.id))
    expect(body.queue.completedItemIds).toEqual([])
    expect(body.queue.currentItemId).toBe(body.plan.items[0].id)
    expect(body.queue.totalTrialsInSession).toBe(0)
    expect(body.queue.sessionCriterionPercent).toBe(0)
    expect(body.audit).toBeTypeOf('object')
  })

  it('refuses an anonymous request', async () => {
    const res = await route.GET(new globalThis.Request(PATH))
    expect(res.status).toBe(401)
  })
})

describe('POST records trials and moves the plan', () => {
  it('answers 400 when record_trial arrives without a trial', async () => {
    const { status, body } = await post({ action: 'record_trial', plan: await freshPlan() })
    expect(status).toBe(400)
    expect(body).toEqual({
      ok: false,
      error: 'Trial payload required for record_trial action',
    })
  })

  it('answers 404 for a trial against an item that is not in the plan', async () => {
    const { status, body } = await post({
      action: 'record_trial',
      plan: await freshPlan(),
      trial: { itemId: 'dist-99', isCorrect: true },
    })
    expect(status).toBe(404)
    expect(body.ok).toBe(false)
    expect(body.error).toBe('Item with id dist-99 not found in plan')
  })

  it('rewrites only the item the trial names, and moves updatedAt', async () => {
    const plan = await freshPlan()
    vi.setSystemTime(LATER)
    const { status, body } = await post({
      action: 'record_trial',
      plan,
      trial: { itemId: plan.items[1].id, isCorrect: true, latencyMs: 900 },
    })
    vi.setSystemTime(NOW)

    expect(status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.action).toBe('record_trial')
    expect(body.plan.updatedAt).toBe(LATER.toISOString())
    expect(body.plan.createdAt).toBe(plan.createdAt)
    // Every other item is untouched: one trial moves one item.
    expect(body.plan.items[0]).toEqual(plan.items[0])
    expect(body.plan.items[2]).toEqual(plan.items[2])
    expect(body.plan.items[3]).toEqual(plan.items[3])
    expect(body.plan.items[1].sessionCorrectCount).toBe(1)
    expect(body.plan.items[1].trialsInCurrentSession).toBe(1)
    expect(body.plan.items[1].lastReviewedAt).toBe(LATER.toISOString())
    expect(body.updatedItem).toEqual(body.plan.items[1])
    // The acquisition criterion is two correct in a row, so one trial does not meet it.
    expect(body.justMetCriterion).toBe(false)
    expect(body.queue.currentItemId).toBe(plan.items[0].id)
  })

  it('flags the trial that meets the acquisition criterion', async () => {
    const plan = await freshPlan()
    const itemId = plan.items[0].id
    const first = await post({
      action: 'record_trial',
      plan,
      trial: { itemId, isCorrect: true },
    })
    const second = await post({
      action: 'record_trial',
      plan: first.body.plan,
      trial: { itemId, isCorrect: true },
    })

    expect(first.body.justMetCriterion).toBe(false)
    expect(second.body.justMetCriterion).toBe(true)
    expect(second.body.plan.items[0].sessionCriterionMet).toBe(true)
    expect(second.body.queue.completedItemIds).toEqual([itemId])
    expect(second.body.queue.currentItemId).toBe(plan.items[1].id)
    expect(second.body.queue.sessionCriterionPercent).toBe(25)
  })

  it('advances the plan to the next wave once every item meets criterion', async () => {
    const plan = await freshPlan()
    const met = {
      ...plan,
      items: plan.items.map((item: Json) => ({
        ...item,
        sessionCriterionMet: true,
        trialsInCurrentSession: 2,
      })),
    }
    const { status, body } = await post({ action: 'advance_session', plan: met })

    expect(status).toBe(200)
    expect(body.action).toBe('advance_session')
    expect(body.sessionSummary.sessionIndex).toBe(0)
    expect(body.sessionSummary.totalItems).toBe(plan.items.length)
    expect(body.sessionSummary.totalTrials).toBe(plan.items.length * 2)
    expect(body.sessionSummary.averageTrialsToCriterion).toBe(2)
    expect(body.sessionSummary.completedAt).toBe(NOW.toISOString())
    expect(body.plan.currentSessionIndex).toBe(1)
    expect(body.plan.sessionHistory).toHaveLength(1)
    expect(body.plan.updatedAt).toBe(NOW.toISOString())
    expect(
      body.plan.items.every(
        (item: Json) => item.sessionCriterionMet === false && item.trialsInCurrentSession === 0,
      ),
    ).toBe(true)
    expect(body.queue.sessionCriterionPercent).toBe(0)
    expect(body.audit).toBeTypeOf('object')
  })

  it('answers 500 when an item is still below criterion', async () => {
    // The engine refuses to advance a wave with work left; the route answers its own envelope.
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { status, body } = await post({
      action: 'advance_session',
      plan: await freshPlan(),
    })
    quiet.mockRestore()
    expect(status).toBe(500)
    expect(body.error).toBe('Internal error')
  })

  it('answers the audit alone for the audit action', async () => {
    const plan = await freshPlan()
    const { status, body } = await post({ action: 'audit', plan })

    expect(status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.action).toBe('audit')
    expect(body.audit).toBeTypeOf('object')
    expect(body).not.toHaveProperty('plan')
    expect(body).not.toHaveProperty('queue')
  })

  it('synthesizes one deck card per item', async () => {
    const plan = await freshPlan()
    const { status, body } = await post({ action: 'synthesize_deck', plan })

    expect(status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.action).toBe('synthesize_deck')
    expect(body.cards).toHaveLength(plan.items.length)
    expect(body.totalCards).toBe(body.cards.length)
    expect(body.cards[0].id).toBe(`sr-card-${plan.items[0].id}`)
    expect(body.cards[0].prompt).toBe(plan.items[0].prompt)
    expect(body.cards[0].targetAnswer).toBe(plan.items[0].targetAnswer)
  })

  it('refuses an action it does not know', async () => {
    const { status, body } = await post({ action: 'delete_everything', plan: await freshPlan() })
    expect(status).toBe(400)
    expect(body.error).toBe('Invalid request body')
    expect(body.code).toBe('invalid_body')
  })
})
