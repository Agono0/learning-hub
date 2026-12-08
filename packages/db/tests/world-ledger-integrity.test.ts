/**
 * Study coin ledger integrity (spec 30/ECO-509, ECO-407, ECO-302).
 *
 * The ledger is append-only and the balance is derived from it. Refunds post an
 * opposite entry keyed by an idempotency key, a repeated key is a no-op that
 * reports already applied, and a replayed focus session or day never pays
 * twice. Every rule here is asserted directly, not only through the happy path.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { revlog, studyCoinLedger } from '../src/schema'
import {
  claimDailyStudyGoal,
  COIN_REASONS,
  DAILY_STUDY_GOAL_COINS,
  DAILY_STUDY_GOAL_REVIEWS,
  getCoinBalance,
  getMarketCatalog,
  getUserAvatar,
  ItemAlreadyRefundedError,
  ItemNotPurchasedError,
  isRefundReference,
  purchaseMarketItem,
  PURCHASABLE_CATEGORIES,
  recordCoinTransaction,
  recordCoinTransactionOnce,
  refundMarketPurchase,
  refundReferenceId,
} from '../src/repos/world'

let tmp: string
let activeDb: LearningHubDB

/** Each test runs on its own user so no test inherits another's unlocks or balance. */
let USER = 'ledger-integrity-user'
let userSeq = 0

beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'lh-ledger-integrity-'))
  activeDb = await initDb({ path: join(tmp, 'integrity.db') })
  setDb(activeDb)
})

beforeEach(() => {
  userSeq += 1
  USER = `ledger-integrity-user-${userSeq}`
  recordCoinTransaction({
    userId: USER,
    amount: 5000,
    reason: 'welcome_bonus',
    referenceId: 'seed',
  })
})

afterAll(() => {
  activeDb.$client.close()
})

function ledgerRows() {
  return activeDb
    .select()
    .from(studyCoinLedger)
    .all()
    .filter((row) => row.userId === USER)
}

function balance(): number {
  return getCoinBalance(USER)
}

/** Sum of every ledger amount — the balance the chain is supposed to prove. */
function derivedBalance(): number {
  return ledgerRows().reduce((sum, row) => sum + row.amount, 0)
}

/** The cheapest real purchasable item in the seeded catalog. */
function affordableItem() {
  const item = getMarketCatalog()
    .filter(
      (i) =>
        PURCHASABLE_CATEGORIES.includes(i.category) &&
        !i.isDefault &&
        Number.isInteger(i.priceCoins) &&
        i.priceCoins > 0,
    )
    .sort((a, b) => a.priceCoins - b.priceCoins)[0]
  if (!item) throw new Error('catalog has no purchasable item')
  return item
}

describe('refund and reversal (ECO-509)', () => {
  it('posts an opposite entry and revokes the unlock without touching the purchase row', () => {
    const item = affordableItem()
    const before = balance()
    const purchase = purchaseMarketItem(item.id, USER)
    const purchaseRow = ledgerRows().find((row) => row.id === purchase.transaction.id)!
    const afterPurchase = balance()
    expect(afterPurchase).toBe(before - item.priceCoins)
    expect(
      getUserAvatar(USER).unlockedItems.concat(
        getUserAvatar(USER).unlockedTrees,
        getUserAvatar(USER).unlockedCharacters,
      ),
    ).toContain(item.id)

    const refund = refundMarketPurchase(item.id, { userId: USER, idempotencyKey: 'refund-key-1' })
    expect(refund.applied).toBe(true)
    expect(refund.alreadyApplied).toBe(false)
    expect(refund.amount).toBe(item.priceCoins)
    expect(refund.transaction.amount).toBe(item.priceCoins)
    expect(refund.balance).toBe(before)
    expect(balance()).toBe(before)
    expect(refundReferenceId(item.id, 'refund-key-1')).toBe(refund.transaction.referenceId)
    expect(isRefundReference(refund.transaction.referenceId)).toBe(true)

    // The purchase row is still there, byte for byte: nothing was updated or deleted.
    const stillThere = ledgerRows().find((row) => row.id === purchaseRow.id)!
    expect(stillThere).toEqual(purchaseRow)
    expect(ledgerRows().filter((row) => row.referenceId === item.id)).toHaveLength(1)

    // The unlock is gone again.
    const avatar = getUserAvatar(USER)
    expect(
      avatar.unlockedItems.concat(avatar.unlockedTrees, avatar.unlockedCharacters),
    ).not.toContain(item.id)
  })

  it('treats a repeated idempotency key as a no-op that reports already applied', () => {
    const item = affordableItem()
    purchaseMarketItem(item.id, USER)
    const first = refundMarketPurchase(item.id, { userId: USER, idempotencyKey: 'repeat-key' })
    const rowsAfterFirst = ledgerRows().length
    const balanceAfterFirst = balance()

    const second = refundMarketPurchase(item.id, { userId: USER, idempotencyKey: 'repeat-key' })
    expect(second.applied).toBe(false)
    expect(second.alreadyApplied).toBe(true)
    expect(second.transaction.id).toBe(first.transaction.id)
    expect(second.balance).toBe(balanceAfterFirst)
    expect(ledgerRows()).toHaveLength(rowsAfterFirst)
    expect(balance()).toBe(balanceAfterFirst)
  })

  it('refuses a second, different key for the same purchase instead of paying twice', () => {
    const item = affordableItem()
    purchaseMarketItem(item.id, USER)
    refundMarketPurchase(item.id, { userId: USER, idempotencyKey: 'key-a' })
    const rowsAfterRefund = ledgerRows().length
    const balanceAfterRefund = balance()

    expect(() => refundMarketPurchase(item.id, { userId: USER, idempotencyKey: 'key-b' })).toThrow(
      ItemAlreadyRefundedError,
    )
    expect(ledgerRows()).toHaveLength(rowsAfterRefund)
    expect(balance()).toBe(balanceAfterRefund)
  })

  it('refuses to refund an item that was never bought and rejects a blank key', () => {
    const item = affordableItem()
    const neverBought = getMarketCatalog().find(
      (i) => PURCHASABLE_CATEGORIES.includes(i.category) && i.id !== item.id && !i.isDefault,
    )
    if (neverBought) {
      expect(() =>
        refundMarketPurchase(neverBought.id, { userId: USER, idempotencyKey: 'x' }),
      ).toThrow(ItemNotPurchasedError)
    }
    purchaseMarketItem(item.id, USER)
    expect(() => refundMarketPurchase(item.id, { userId: USER, idempotencyKey: '   ' })).toThrow(
      /idempotency key/,
    )
  })

  it('keeps a refund row distinguishable from a purchase row for the same item', () => {
    const item = affordableItem()
    const purchase = purchaseMarketItem(item.id, USER)
    const refund = refundMarketPurchase(item.id, { userId: USER, idempotencyKey: 'distinguish' })
    const again = purchaseMarketItem(item.id, USER)

    // Three rows, three references: the purchase names the item, the refund
    // carries the marker, and the second purchase is its own row.
    expect(purchase.transaction.referenceId).toBe(item.id)
    expect(again.transaction.referenceId).toBe(item.id)
    expect(refund.transaction.referenceId).not.toBe(item.id)
    expect(isRefundReference(refund.transaction.referenceId)).toBe(true)
    expect(isRefundReference(purchase.transaction.referenceId)).toBe(false)
    expect(purchase.transaction.amount).toBeLessThan(0)
    expect(refund.transaction.amount).toBeGreaterThan(0)
    expect(again.transaction.id).toBeGreaterThan(refund.transaction.id)
    // Only one refund marker exists for the item even after the re-purchase.
    expect(ledgerRows().filter((row) => isRefundReference(row.referenceId))).toHaveLength(1)
    expect(balance()).toBe(derivedBalance())
  })

  it('keeps the balance equal to the sum of the ledger after refunds', () => {
    const item = affordableItem()
    purchaseMarketItem(item.id, USER)
    refundMarketPurchase(item.id, { userId: USER, idempotencyKey: 'sum-check' })
    expect(balance()).toBe(derivedBalance())
  })
})

describe('one-shot coin entries (ECO-407)', () => {
  it('mints once per reference and reports the existing row on replay', () => {
    const before = balance()
    const first = recordCoinTransactionOnce({
      userId: USER,
      amount: 7,
      reason: 'verified_focus_block',
      referenceId: 'focus_session-abc',
    })
    expect(first.applied).toBe(true)
    expect(first.balance).toBe(before + 7)

    const replay = recordCoinTransactionOnce({
      userId: USER,
      amount: 7,
      reason: 'verified_focus_block',
      referenceId: 'focus_session-abc',
    })
    expect(replay.applied).toBe(false)
    expect(replay.alreadyApplied).toBe(true)
    expect(replay.transaction.id).toBe(first.transaction.id)
    expect(balance()).toBe(before + 7)
    expect(balance()).toBe(derivedBalance())
  })

  it('rejects a non-positive, fractional or unreferenced entry', () => {
    expect(() =>
      recordCoinTransactionOnce({
        userId: USER,
        amount: 0,
        reason: 'verified_focus_block',
        referenceId: 'z',
      }),
    ).toThrow(/positive whole amount/)
    expect(() =>
      recordCoinTransactionOnce({
        userId: USER,
        amount: -5,
        reason: 'verified_focus_block',
        referenceId: 'z',
      }),
    ).toThrow(/positive whole amount/)
    expect(() =>
      recordCoinTransactionOnce({
        userId: USER,
        amount: 1.5,
        reason: 'verified_focus_block',
        referenceId: 'z',
      }),
    ).toThrow(/positive whole amount/)
    expect(() =>
      recordCoinTransactionOnce({
        userId: USER,
        amount: 5,
        reason: 'verified_focus_block',
        referenceId: '  ',
      }),
    ).toThrow(/reference id/)
  })
})

describe('daily study goal (ECO-302)', () => {
  const day = '2026-03-04'
  const dayStart = Date.parse(`${day}T00:00:00Z`)

  function addReviews(count: number) {
    for (let i = 0; i < count; i += 1) {
      activeDb
        .insert(revlog)
        .values({
          id: dayStart + 60_000 * i,
          cardId: 1000 + i,
          rating: 3,
          state: 2,
          elapsedDays: 1,
          scheduledDays: 2,
          timeMs: 4000,
          reviewedAt: new Date(dayStart + 60_000 * i).toISOString(),
        })
        .run()
    }
  }

  it('pays nothing on a day that has not met the review goal', () => {
    const before = ledgerRows().length
    const result = claimDailyStudyGoal(day, USER)
    expect('unmet' in result && result.unmet).toBe(true)
    expect(result.applied).toBe(false)
    expect(ledgerRows()).toHaveLength(before)
  })

  it('pays the fixed amount once the day holds enough verified reviews, and only once', () => {
    addReviews(DAILY_STUDY_GOAL_REVIEWS)
    const before = balance()
    const first = claimDailyStudyGoal(day, USER)
    expect('unmet' in first).toBe(false)
    expect(first.applied).toBe(true)
    expect(first.reviewsToday).toBe(DAILY_STUDY_GOAL_REVIEWS)
    expect(balance()).toBe(before + DAILY_STUDY_GOAL_COINS)

    const replay = claimDailyStudyGoal(day, USER)
    expect('unmet' in replay).toBe(false)
    expect(replay.applied).toBe(false)
    expect(replay.alreadyApplied).toBe(true)
    expect(balance()).toBe(before + DAILY_STUDY_GOAL_COINS)
    expect(balance()).toBe(derivedBalance())
  })

  it('rejects a day key that is not a calendar day', () => {
    expect(() => claimDailyStudyGoal('2026-3-4', USER)).toThrow(/YYYY-MM-DD/)
    expect(() => claimDailyStudyGoal('not-a-day', USER)).toThrow(/YYYY-MM-DD/)
  })

  it('writes every ledger reason through the closed list only', () => {
    expect(COIN_REASONS).toContain('daily_study_goal')
    expect(COIN_REASONS).toContain('verified_focus_block')
    // A refund reuses the purchase reason with an opposite amount, so the
    // closed reason list needed no new member and no schema change.
    expect(COIN_REASONS).toHaveLength(7)
    expect(() => recordCoinTransaction({ userId: USER, amount: 1, reason: 'made_up_reason' })).toThrow(
      /Unknown coin reason/,
    )
  })
})
