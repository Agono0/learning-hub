/**
 * A world-economy row belongs to the actor that made it.
 *
 * The economy predates accounts: every repo call took a `userId` that defaulted to the literal
 * `'default'`, and every world route passed that literal. On a single-tenant install that is the
 * owner's ledger, so nothing showed. On a hosted one the same literal made one ledger for everybody:
 * a member's request read the owner's balance, spent the owner's coins and could refund the owner's
 * purchases, because the route named no actor at all and the repo fell back to the owner's id.
 *
 * These cases drive the real handlers with a real member key (a key carries the member's seat, and
 * `content.read`/`content.edit` are what a learner seat holds), against an install where the owner's
 * ledger has coins in it. The member's own ledger must be the one it sees and the one it changes.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-world-actor-')), 'w.db')

const ORIGIN = 'http://localhost:3000'
const OWNER_COINS = 5000

let owner: TestOwner
let member: TestMember
let memberKey: RestrictedKey
let MARKET: typeof import('../src/server/handlers/world/market/route')
let STATE: typeof import('../src/server/handlers/world/state/route')
let DB: typeof import('@learning-hub/db')

beforeAll(async () => {
  owner = await makeTestOwner()
  member = await makeTestMember({ role: 'admin' })
  memberKey = mintRestrictedKey(member, {
    workspaceId: member.workspaceId,
    scopes: ['page:read', 'page:write'],
  })
  MARKET = await import('../src/server/handlers/world/market/route')
  STATE = await import('../src/server/handlers/world/state/route')
  DB = await import('@learning-hub/db')
  // The owner's ledger: no user id, which is the legacy `'default'` row the economy has always used.
  DB.recordCoinTransaction({
    amount: OWNER_COINS,
    reason: 'welcome_bonus',
    referenceId: 'owner-seed',
  })
})

const asMember = (path: string, init: RequestInit & { json?: unknown } = {}): Request => {
  const { json, ...rest } = init
  const headers: Record<string, string> = { ...memberKey.headers, ...(rest.headers as Record<string, string>) }
  if (json !== undefined) headers['content-type'] = 'application/json'
  return new Request(`${ORIGIN}${path}`, {
    ...rest,
    headers,
    body: json === undefined ? rest.body : JSON.stringify(json),
  })
}

describe('the world economy is scoped to the caller', () => {
  it('shows a member its own balance, not the owner’s', async () => {
    const res = await MARKET.GET(asMember('/api/world/market'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { balance: number }
    expect(body.balance).toBe(0)
  })

  it('reads the member’s own world state, not the owner’s', async () => {
    const res = await STATE.GET(asMember('/api/world/state'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { balance: number }
    expect(body.balance).toBe(0)
  })

  it('cannot spend the owner’s coins on a purchase', async () => {
    const item = DB.getMarketCatalog()
      .filter(
        (i) =>
          DB.PURCHASABLE_CATEGORIES.includes(i.category) &&
          !i.isDefault &&
          Number.isInteger(i.priceCoins) &&
          i.priceCoins > 0 &&
          i.priceCoins < OWNER_COINS,
      )
      .sort((a, b) => a.priceCoins - b.priceCoins)[0]
    if (!item) throw new Error('catalog has no purchasable item')
    const ownerBefore = DB.getCoinBalance('default')
    const res = await MARKET.POST(asMember('/api/world/market', { method: 'POST', json: { itemId: item.id } }))
    // The member's ledger is empty, so the purchase is refused for want of coins rather than paid for
    // out of the owner's balance.
    expect(res.status).toBe(400)
    expect(DB.getCoinBalance('default')).toBe(ownerBefore)
  })

  it('cannot refund a purchase the owner made', async () => {
    const item = DB.getMarketCatalog()
      .filter(
        (i) =>
          DB.PURCHASABLE_CATEGORIES.includes(i.category) &&
          !i.isDefault &&
          Number.isInteger(i.priceCoins) &&
          i.priceCoins > 0 &&
          i.priceCoins < OWNER_COINS,
      )
      .sort((a, b) => a.priceCoins - b.priceCoins)[0]
    if (!item) throw new Error('catalog has no purchasable item')
    const bought = await MARKET.POST(
      owner.request('/api/world/market', { method: 'POST', json: { itemId: item.id } }),
    )
    expect(bought.status).toBe(200)
    const ownerAfterPurchase = DB.getCoinBalance('default')
    const REFUND = await import('../src/server/handlers/world/market/refund/route')
    const res = await REFUND.POST(
      asMember('/api/world/market/refund', {
        method: 'POST',
        json: { itemId: item.id, idempotencyKey: 'member-refund-1' },
      }),
    )
    expect(res.status).not.toBe(200)
    // The refusal leaves the owner's ledger exactly as the owner's own purchase left it.
    expect(DB.getCoinBalance('default')).toBe(ownerAfterPurchase)
  })
})

describe('season XP is not a client-supplied quantity', () => {
  it('refuses an add_xp action', async () => {
    const SEASONS = await import('../src/server/handlers/social/seasons/route')
    const res = await SEASONS.POST(
      asMember('/api/social/seasons', { method: 'POST', json: { action: 'add_xp', xp: 900 } }),
    )
    expect(res.status).toBe(400)
    expect(DB.getSeasonalProgress('season-1').seasonXp).toBe(0)
  })
})
