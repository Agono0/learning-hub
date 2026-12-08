/**
 * POST /api/world/market refusals (spec 31, area folder 31-learning-economy-and-forest-world).
 *
 * AS-BUILT: the handler caught only `InsufficientCoinsError`, so an unknown item
 * id, an item that cannot be bought and an item already owned each left the
 * route as a bare `Error` and surfaced as a 500. A refused purchase is a client
 * outcome: 404 for an unknown item, 409 for a refusal. Harness shape copied from
 * apps/web/tests/world-refund-daily-goal.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'
import { LOCAL_LEARNER } from '@learning-hub/db/learner'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-world-market-route-')), 'market.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  market: typeof import('../src/server/handlers/world/market/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules

type RefusalBody = {
  ok: boolean
  error?: string
  code?: string
  itemId?: string
  reason?: string
  balance?: number
}

async function post(body: unknown) {
  const res = await M.market.POST(
    new Request('http://localhost/api/world/market', {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
  return { status: res.status, body: (await res.json()) as unknown as RefusalBody }
}

function paidItem() {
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
    market: await import('../src/server/handlers/world/market/route'),
    db: await import('@learning-hub/db'),
  }
  M.db.recordCoinTransaction({ amount: 5000, reason: 'welcome_bonus', referenceId: 'test-seed' })
})

describe('POST /api/world/market refusals', () => {
  it('answers 404 with code not_found for an unknown item id', async () => {
    const res = await post({ itemId: 'no_such_item' })
    expect(res.status).toBe(404)
    expect(res.body.ok).toBe(false)
    expect(res.body.code).toBe('not_found')
    expect(res.body.itemId).toBe('no_such_item')
  })

  it('answers 409 with code not_purchasable for a timer theme', async () => {
    const theme = M.db.getMarketCatalog().find((i) => i.category === 'timer_theme')
    expect(theme).toBeDefined()
    const res = await post({ itemId: theme!.id })
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('not_purchasable')
    expect(res.body.reason).toBe('timer_theme')
  })

  it('answers 409 with code already_owned on a second purchase, and charges once', async () => {
    const item = paidItem()
    const before = M.db.getCoinBalance(LOCAL_LEARNER)

    const first = await post({ itemId: item.id })
    expect(first.status).toBe(200)
    const afterFirst = M.db.getCoinBalance(LOCAL_LEARNER)
    expect(afterFirst).toBe(before - item.priceCoins)

    const second = await post({ itemId: item.id })
    expect(second.status).toBe(409)
    expect(second.body.code).toBe('already_owned')
    expect(second.body.balance).toBe(afterFirst)
    expect(M.db.getCoinBalance(LOCAL_LEARNER)).toBe(afterFirst)
  })
})
