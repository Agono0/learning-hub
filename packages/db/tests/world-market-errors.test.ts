/**
 * Typed market purchase failures (spec 31, area folder 31-learning-economy-and-forest-world).
 *
 * AS-BUILT: `purchaseMarketItem` raised a bare `Error` for an unknown item, an
 * item that cannot be bought and an item already owned, so every caller could
 * only report a server fault. The refund path in the same repository already
 * reports typed refusals (`ItemNotPurchasedError`, `ItemAlreadyRefundedError`);
 * this file pins the purchase side to the same contract.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LOCAL_LEARNER } from '@learning-hub/db/learner'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-world-market-errors-')), 'market.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Db = typeof import('@learning-hub/db')
let db: Db

beforeAll(async () => {
  db = await import('@learning-hub/db')
  db.recordCoinTransaction({ amount: 5000, reason: 'welcome_bonus', referenceId: 'test-seed' })
})

function paidItem() {
  const item = db
    .getMarketCatalog()
    .filter(
      (i) =>
        db.PURCHASABLE_CATEGORIES.includes(i.category) &&
        !i.isDefault &&
        Number.isInteger(i.priceCoins) &&
        i.priceCoins > 0,
    )
    .sort((a, b) => a.priceCoins - b.priceCoins)[0]
  if (!item) throw new Error('catalog has no purchasable item')
  return item
}

describe('purchaseMarketItem failures are typed', () => {
  it('reports an unknown item id as MarketItemNotFoundError', () => {
    expect(() => db.purchaseMarketItem('no_such_item', LOCAL_LEARNER)).toThrow(
      db.MarketItemNotFoundError,
    )
    try {
      db.purchaseMarketItem('no_such_item', LOCAL_LEARNER)
    } catch (err) {
      expect(err).toBeInstanceOf(db.MarketItemNotFoundError)
      expect((err as InstanceType<Db['MarketItemNotFoundError']>).itemId).toBe('no_such_item')
      expect((err as Error).name).toBe('MarketItemNotFoundError')
    }
  })

  it('reports a timer theme as ItemNotPurchasableError with reason timer_theme', () => {
    const theme = db.getMarketCatalog().find((i) => i.category === 'timer_theme')
    expect(theme).toBeDefined()
    try {
      db.purchaseMarketItem(theme!.id, LOCAL_LEARNER)
      throw new Error('expected a refusal')
    } catch (err) {
      expect(err).toBeInstanceOf(db.ItemNotPurchasableError)
      expect((err as InstanceType<Db['ItemNotPurchasableError']>).reason).toBe('timer_theme')
      expect((err as Error).message).toBe(`Item ${theme!.name} cannot be purchased`)
    }
  })

  it('reports a default or unpriced item as ItemNotPurchasableError with reason default_or_price', () => {
    const freebie = db
      .getMarketCatalog()
      .find((i) => db.PURCHASABLE_CATEGORIES.includes(i.category) && i.isDefault)
    expect(freebie).toBeDefined()
    try {
      db.purchaseMarketItem(freebie!.id, LOCAL_LEARNER)
      throw new Error('expected a refusal')
    } catch (err) {
      expect(err).toBeInstanceOf(db.ItemNotPurchasableError)
      expect((err as InstanceType<Db['ItemNotPurchasableError']>).reason).toBe('default_or_price')
    }
  })

  it('reports a second purchase of an owned item as ItemAlreadyUnlockedError and charges once', () => {
    const item = paidItem()
    const before = db.getCoinBalance(LOCAL_LEARNER)
    db.purchaseMarketItem(item.id, LOCAL_LEARNER)
    const afterFirst = db.getCoinBalance(LOCAL_LEARNER)
    expect(afterFirst).toBe(before - item.priceCoins)

    try {
      db.purchaseMarketItem(item.id, LOCAL_LEARNER)
      throw new Error('expected a refusal')
    } catch (err) {
      expect(err).toBeInstanceOf(db.ItemAlreadyUnlockedError)
      expect((err as InstanceType<Db['ItemAlreadyUnlockedError']>).itemId).toBe(item.id)
      expect((err as Error).message).toBe(`Item ${item.name} is already unlocked`)
    }
    expect(db.getCoinBalance(LOCAL_LEARNER)).toBe(afterFirst)
  })
})
