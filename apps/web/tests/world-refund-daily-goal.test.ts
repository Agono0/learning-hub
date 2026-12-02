/**
 * Route tests for the economy additions in commit 4:
 *   POST /api/world/market/refund   (ECO-509, append-only idempotent refund)
 *   POST /api/world/daily-goal      (ECO-302, the daily_study_goal writer)
 *   POST /api/world/verify/focus    (ECO-407, replaying a session id pays once)
 * Harness shape copied from apps/web/tests/world-ledger-export.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerInit } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-world-refund-test-')), 'refund.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  refund: typeof import('../src/server/handlers/world/market/refund/route')
  dailyGoal: typeof import('../src/server/handlers/world/daily-goal/route')
  focus: typeof import('../src/server/handlers/world/verify/focus/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules

type RefundBody = {
  ok: boolean
  applied?: boolean
  alreadyApplied?: boolean
  amount?: number
  balance: number
  error?: string
}
type DailyGoalBody = {
  ok: boolean
  dateKey: string
  reviewsToday: number
  met: boolean
  applied: boolean
  alreadyApplied: boolean
  balance: number
}
type FocusBody = {
  ok: boolean
  valid: boolean
  coinsAwarded: number
  alreadyCredited: boolean
  balance: number
}

async function post(path: string, body: unknown, handler: (req: Request) => Promise<Response>) {
  const res = await handler(
    new Request(
      `http://localhost${path}`,
      ownerInit({
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    ),
  )
  return { status: res.status, body: (await res.json()) as never }
}

function cheapestItem() {
  const item = M.db
    .getMarketCatalog()
    .filter(
      (i) =>
        M.db.PURCHASABLE_CATEGORIES.includes(i.category) &&
        !i.isDefault &&
        Number.isInteger(i.priceCoins) &&
        i.priceCoins > 0,
    )
    .sort((a, b) => a.priceCoins - b.priceCoins)[0]
  if (!item) throw new Error('catalog has no purchasable item')
  return item
}

beforeAll(async () => {
  M = {
    refund: await import('../src/server/handlers/world/market/refund/route'),
    dailyGoal: await import('../src/server/handlers/world/daily-goal/route'),
    focus: await import('../src/server/handlers/world/verify/focus/route'),
    db: await import('@learning-hub/db'),
  }
  // The seeded default user starts on the 50-coin welcome bonus; the cheapest
  // catalog item costs more, so fund the purchase explicitly.
  M.db.recordCoinTransaction({ amount: 5000, reason: 'welcome_bonus', referenceId: 'test-seed' })
})

describe('POST /api/world/market/refund (ECO-509)', () => {
  it('refunds once, reports already applied on the same key, and refuses a second key', async () => {
    const item = cheapestItem()
    const purchase = M.db.purchaseMarketItem(item.id)
    const balanceAfterPurchase = M.db.getCoinBalance()

    const first = await post(
      '/api/world/market/refund',
      { itemId: item.id, idempotencyKey: 'route-key-1' },
      M.refund.POST,
    )
    const firstBody = first.body as unknown as RefundBody
    expect(first.status).toBe(200)
    expect(firstBody.applied).toBe(true)
    expect(firstBody.alreadyApplied).toBe(false)
    expect(firstBody.amount).toBe(item.priceCoins)
    expect(firstBody.balance).toBe(balanceAfterPurchase + item.priceCoins)

    const repeat = await post(
      '/api/world/market/refund',
      { itemId: item.id, idempotencyKey: 'route-key-1' },
      M.refund.POST,
    )
    const repeatBody = repeat.body as unknown as RefundBody
    expect(repeat.status).toBe(200)
    expect(repeatBody.applied).toBe(false)
    expect(repeatBody.alreadyApplied).toBe(true)
    expect(repeatBody.balance).toBe(firstBody.balance)

    const other = await post(
      '/api/world/market/refund',
      { itemId: item.id, idempotencyKey: 'route-key-2' },
      M.refund.POST,
    )
    expect(other.status).toBe(409)
    expect((other.body as unknown as RefundBody).error).toMatch(/already refunded/)
    expect(M.db.getCoinBalance()).toBe(firstBody.balance)

    // The purchase row is untouched: append-only, no update, no delete.
    const rows = M.db.getCoinTransactions('default', 200, 0)
    const purchaseRow = rows.find((row) => row.id === purchase.transaction.id)!
    expect(purchaseRow.amount).toBe(-item.priceCoins)
    expect(purchaseRow.balanceAfter).toBe(purchase.transaction.balanceAfter)
  })

  it('answers 404 for an item that was never bought', async () => {
    const item = cheapestItem()
    const other = M.db
      .getMarketCatalog()
      .find(
        (i) => M.db.PURCHASABLE_CATEGORIES.includes(i.category) && i.id !== item.id && !i.isDefault,
      )
    if (!other) return
    const res = await post(
      '/api/world/market/refund',
      { itemId: other.id, idempotencyKey: 'nope' },
      M.refund.POST,
    )
    expect(res.status).toBe(404)
  })

  it('rejects a request with no idempotency key', async () => {
    const res = await post('/api/world/market/refund', { itemId: 'head_straw_hat' }, M.refund.POST)
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
  })
})

describe('POST /api/world/daily-goal (ECO-302)', () => {
  const day = '2026-04-06'

  it('pays nothing before the day meets the review goal, then pays once', async () => {
    const unmet = await post('/api/world/daily-goal', { dateKey: day }, M.dailyGoal.POST)
    const unmetBody = unmet.body as unknown as DailyGoalBody
    expect(unmet.status).toBe(200)
    expect(unmetBody.met).toBe(false)
    expect(unmetBody.applied).toBe(false)

    const startMs = Date.parse(`${day}T00:00:00Z`)
    for (let i = 0; i < M.db.DAILY_STUDY_GOAL_REVIEWS; i += 1) {
      M.db
        .getDb()
        .insert(M.db.revlog)
        .values({
          id: startMs + 60_000 * i,
          cardId: 5000 + i,
          rating: 3,
          state: 2,
          elapsedDays: 1,
          scheduledDays: 2,
          timeMs: 4000,
          reviewedAt: new Date(startMs + 60_000 * i).toISOString(),
        })
        .run()
    }

    const before = M.db.getCoinBalance()
    const met = await post('/api/world/daily-goal', { dateKey: day }, M.dailyGoal.POST)
    const metBody = met.body as unknown as DailyGoalBody
    expect(metBody.met).toBe(true)
    expect(metBody.applied).toBe(true)
    expect(metBody.balance).toBe(before + M.db.DAILY_STUDY_GOAL_COINS)

    const replay = await post('/api/world/daily-goal', { dateKey: day }, M.dailyGoal.POST)
    const replayBody = replay.body as unknown as DailyGoalBody
    expect(replayBody.applied).toBe(false)
    expect(replayBody.alreadyApplied).toBe(true)
    expect(replayBody.balance).toBe(metBody.balance)
  })

  it('rejects a day key that is not a calendar day', async () => {
    const res = await post('/api/world/daily-goal', { dateKey: 'yesterday' }, M.dailyGoal.POST)
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
  })
})

describe('POST /api/world/verify/focus (ECO-407)', () => {
  const session = {
    sessionId: 'focus-session-route-1',
    plannedMinutes: 25,
    actualSeconds: 1500,
    heartbeatsCount: 25,
    completedWithoutExit: true,
  }

  it('credits a session once and reports already credited when it is replayed', async () => {
    const before = M.db.getCoinBalance()
    const first = await post('/api/world/verify/focus', session, M.focus.POST)
    const firstBody = first.body as unknown as FocusBody
    expect(firstBody.valid).toBe(true)
    expect(firstBody.coinsAwarded).toBeGreaterThan(0)
    expect(firstBody.alreadyCredited).toBe(false)
    expect(firstBody.balance).toBe(before + firstBody.coinsAwarded)

    const replay = await post('/api/world/verify/focus', session, M.focus.POST)
    const replayBody = replay.body as unknown as FocusBody
    expect(replayBody.alreadyCredited).toBe(true)
    expect(replayBody.coinsAwarded).toBe(0)
    expect(replayBody.balance).toBe(firstBody.balance)
  })

  it('requires a session id so a session cannot be credited anonymously', async () => {
    const res = await post(
      '/api/world/verify/focus',
      { plannedMinutes: 25, actualSeconds: 1500, heartbeatsCount: 25, completedWithoutExit: true },
      M.focus.POST,
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
  })
})
