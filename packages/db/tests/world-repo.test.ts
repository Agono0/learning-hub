import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { coinTransactionReasonSchema } from '@learning-hub/core/world'
import { LOCAL_LEARNER } from '@learning-hub/db/learner'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { revlog } from '../src/schema'
import {
  addForestPlot,
  countForestPlots,
  getCoinBalance,
  getCoinTransactions,
  getForestPlots,
  PURCHASABLE_CATEGORIES,
  resolvePayableReview,
  COIN_REASONS,
  getMarketCatalog,
  InsufficientCoinsError,
  getUserAvatar,
  getWorldSettings,
  purchaseMarketItem,
  recordCoinTransaction,
  updateUserAvatar,
  updateWorldSettings,
} from '../src/repos/world'

// The world repos resolve their connection via getDb() internally, so point
// the active instance at a throwaway temp database. Never let them touch the
// developer database (data/learning-hub.db) — zero-mutation invariant
// (docs/TEST_INFRA.md); a parallel vitest worker opening it concurrently can
// also hit SQLITE_IOERR/locked on the WAL sidecar files on Windows.
let tmp: string
let activeDb: LearningHubDB

beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'lh-world-'))
  activeDb = await initDb({ path: join(tmp, 'world.db') })
  setDb(activeDb)
})

afterAll(() => {
  try {
    ;(activeDb as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

describe('3D World & Economy Repositories', () => {
  it('pages the coin transaction list with limit and offset (ECO-309)', () => {
    const userId = 'paging-user-' + Math.random().toString(36).slice(2)
    for (let i = 0; i < 25; i++) {
      recordCoinTransaction({ userId, amount: 1, reason: 'verified_review', referenceId: `r${i}` })
    }

    const page1 = getCoinTransactions(userId, 20)
    const page2 = getCoinTransactions(userId, 20, 20)

    // Newest first: page 1 holds the 20 newest rows, page 2 the 5 oldest.
    expect(page1).toHaveLength(20)
    expect(page2).toHaveLength(5)
    expect(page1[0]!.referenceId).toBe('r24')
    expect(page2[4]!.referenceId).toBe('r0')

    // Pages do not overlap and together cover the history in order.
    const ids = new Set(page1.map((r) => r.id))
    expect(page2.every((r) => !ids.has(r.id))).toBe(true)
    expect([...page1, ...page2].map((r) => r.referenceId)).toEqual(
      Array.from({ length: 25 }, (_, i) => `r${24 - i}`),
    )
  })

  it('clamps an invalid paging offset to zero', () => {
    const userId = 'paging-clamp-user-' + Math.random().toString(36).slice(2)
    recordCoinTransaction({ userId, amount: 5, reason: 'verified_review' })

    expect(getCoinTransactions(userId, 20, Number.NaN)).toHaveLength(1)
    expect(getCoinTransactions(userId, 20, -3)).toHaveLength(1)
    expect(getCoinTransactions(userId, 20, 2.7)).toHaveLength(0)
  })

  it('manages user avatar customizations, equipped gear, and unlocked items', () => {
    const userId = 'avatar-user-' + Math.random().toString(36).slice(2)
    const avatar = getUserAvatar(userId)
    expect(avatar.characterId).toBe('char_apprentice')
    expect(avatar.unlockedCharacters).toContain('char_apprentice')

    const updated = updateUserAvatar(userId, {
      equippedHead: 'head_straw_hat',
      equippedSkin: 'forest_ranger',
    })
    expect(updated.equippedHead).toBe('head_straw_hat')
    expect(updated.equippedSkin).toBe('forest_ranger')
  })

  it('counts forest plots for the placement index (ECO-605)', () => {
    const userId = 'count-user-' + Math.random().toString(36).slice(2)
    expect(countForestPlots(userId)).toBe(0)
    for (let i = 0; i < 51; i++) {
      addForestPlot({
        userId,
        treeType: 'tree_oak',
        posX: i,
        posY: 0,
        posZ: 0,
        durationMinutes: 25,
      })
    }
    expect(countForestPlots(userId)).toBe(51)
    // The capped list read used before returned at most 50 here.
    expect(getForestPlots(userId, 50)).toHaveLength(50)
  })

  it('records planted forest trees from focus sessions', () => {
    const userId = 'plot-user-' + Math.random().toString(36).slice(2)
    const plot = addForestPlot({
      userId,
      treeType: 'tree_sakura',
      growthStage: 'mature',
      posX: 12.5,
      posY: 0,
      posZ: -8.2,
      durationMinutes: 50,
    })
    expect(plot.id).toBeDefined()
    expect(plot.treeType).toBe('tree_sakura')

    const plots = getForestPlots(userId)
    expect(plots.length).toBeGreaterThan(0)
    expect(plots[0].treeType).toBe('tree_sakura')
  })

  it('records verified study coin transactions with cryptographic balance tracking', () => {
    const userId = 'coin-user-' + Math.random().toString(36).slice(2)
    const initial = getCoinBalance(userId)

    const tx1 = recordCoinTransaction({
      userId,
      amount: 100,
      reason: 'welcome_bonus',
    })
    expect(tx1.balanceAfter).toBe(initial + 100)
    expect(tx1.signature).toHaveLength(64)

    const tx2 = recordCoinTransaction({
      userId,
      amount: 30,
      reason: 'verified_focus_block',
      referenceId: 'session_99',
    })
    expect(tx2.balanceAfter).toBe(initial + 130)

    const balance = getCoinBalance(userId)
    expect(balance).toBe(initial + 130)

    const txList = getCoinTransactions(userId)
    expect(txList.length).toBeGreaterThanOrEqual(2)

    // Insufficient coins error
    expect(() =>
      recordCoinTransaction({
        userId,
        amount: -99999,
        reason: 'market_purchase',
      }),
    ).toThrow('Insufficient study coins')
  })

  it('allows purchasing market items with coins and unlocks them on the avatar', () => {
    const userId = 'buyer-user-' + Math.random().toString(36).slice(2)
    // Give user coins
    recordCoinTransaction({
      userId,
      amount: 500,
      reason: 'welcome_bonus',
    })

    const catalog = getMarketCatalog()
    expect(catalog.length).toBeGreaterThan(10)

    // Purchase straw hat (100 coins)
    const result = purchaseMarketItem('head_straw_hat', userId)
    expect(result.avatar.unlockedItems).toContain('head_straw_hat')
    expect(result.transaction.amount).toBe(-100)

    // Cannot purchase again
    expect(() => purchaseMarketItem('head_straw_hat', userId)).toThrow('already unlocked')
  })

  it('purchases companions and decor into unlocked items and equips a companion', () => {
    const userId = 'companion-user-' + Math.random().toString(36).slice(2)
    recordCoinTransaction({
      userId,
      amount: 1000,
      reason: 'welcome_bonus',
    })

    const fox = purchaseMarketItem('comp_fox', userId)
    expect(fox.avatar.unlockedItems).toContain('comp_fox')
    expect(fox.avatar.equippedCompanion).toBeNull()

    const bench = purchaseMarketItem('decor_bench', userId)
    expect(bench.avatar.unlockedItems).toContain('decor_bench')

    // Equip the companion
    updateUserAvatar(userId, { equippedCompanion: 'comp_fox' })
    expect(getUserAvatar(userId).equippedCompanion).toBe('comp_fox')

    // Timer themes are free defaults and must never be purchasable
    expect(() => purchaseMarketItem('timer_crystal', userId)).toThrow('cannot be purchased')

    // Insufficient balance blocks further purchases
    expect(() => purchaseMarketItem('comp_dragonling', userId)).toThrow('Insufficient study coins')
  })

  it('counts every plot, not just the newest 50 (spec 07/MKT-39403)', () => {
    const userId = 'count-user-' + Math.random().toString(36).slice(2)
    for (let i = 0; i < 55; i++) {
      addForestPlot({
        userId,
        treeType: 'tree_oak',
        growthStage: 'mature',
        posX: i,
        posY: 0,
        posZ: 0,
        durationMinutes: 25,
      })
    }
    expect(getForestPlots(userId, 50)).toHaveLength(50)
    expect(countForestPlots(userId)).toBe(55)
  })

  it('refuses a default item before any ledger row is written (spec 07/MKT-38703)', () => {
    const userId = 'default-item-user-' + Math.random().toString(36).slice(2)
    recordCoinTransaction({ userId, amount: 500, reason: 'welcome_bonus' })
    const before = getCoinBalance(userId)
    const defaults = getMarketCatalog().filter((i) => i.isDefault && i.category !== 'timer_theme')
    expect(defaults.length).toBeGreaterThan(0)
    for (const item of defaults) {
      expect(() => purchaseMarketItem(item.id, userId)).toThrow('cannot be purchased')
    }
    expect(getCoinBalance(userId)).toBe(before)
  })

  it('every sellable catalog item has a whole price above zero and a known category', () => {
    for (const item of getMarketCatalog()) {
      if (item.isDefault || item.category === 'timer_theme') continue
      expect(PURCHASABLE_CATEGORIES).toContain(item.category)
      expect(Number.isInteger(item.priceCoins)).toBe(true)
      expect(item.priceCoins).toBeGreaterThan(0)
    }
  })

  it('pays a review coin only for a real, recent, unpaid review (spec 07/MKT-39201)', () => {
    const userId = 'review-user-' + Math.random().toString(36).slice(2)
    const now = Date.now()
    const cardId = 9001 + Math.floor(Math.random() * 1000)
    const base = {
      cardId,
      rating: 3,
      state: 2,
      elapsedDays: 1,
      scheduledDays: 3,
      timeMs: 4200,
      reviewedAt: new Date(now).toISOString(),
    }
    activeDb
      .insert(revlog)
      .values({ id: now, ...base })
      .run()
    activeDb
      .insert(revlog)
      .values({ id: now - 3_600_000, ...base, reviewedAt: new Date(now - 3_600_000).toISOString() })
      .run()

    expect(resolvePayableReview(undefined, cardId, userId, now).ok).toBe(false)
    expect(resolvePayableReview(now, cardId + 1, userId, now).ok).toBe(false) // wrong card
    expect(resolvePayableReview(123, cardId, userId, now).ok).toBe(false) // no such row
    expect(resolvePayableReview(now - 3_600_000, cardId, userId, now).ok).toBe(false) // too old

    const ok = resolvePayableReview(now, cardId, userId, now)
    // The row names the workspace the coin belongs to, and the card and time the review was
    // written at, because the route posts the ledger row into that workspace.
    expect(ok).toEqual({
      ok: true,
      rating: 3,
      timeMs: 4200,
      referenceId: `review_${now}`,
      workspaceId: '',
      cardId,
      reviewedAt: base.reviewedAt,
    })
    recordCoinTransaction({
      userId,
      amount: 2,
      reason: 'verified_review',
      referenceId: `review_${now}`,
    })
    const again = resolvePayableReview(now, cardId, userId, now)
    expect(again).toEqual({ ok: false, reason: 'That review already paid' })
  })

  it('persists and updates world and timer view settings', () => {
    const userId = 'settings-user-' + Math.random().toString(36).slice(2)
    const settings = getWorldSettings(userId)
    expect(settings.viewMode).toBe('hybrid')
    expect(settings.timerTheme).toBe('tree')

    const updated = updateWorldSettings(userId, {
      viewMode: 'third_person',
      timerTheme: 'campfire',
      soundscape: 'fire',
    })
    expect(updated.viewMode).toBe('third_person')
    expect(updated.timerTheme).toBe('campfire')
    expect(updated.soundscape).toBe('fire')
  })

  it('a patch changes only the keys sent (spec 07/MKT-39303 rule 7)', () => {
    const userId = 'patch-user-' + Math.random().toString(36).slice(2)
    const before = getWorldSettings(userId)
    const after = updateWorldSettings(userId, { viewMode: 'third_person' })
    expect(after.viewMode).toBe('third_person')
    expect(after.timerTheme).toBe(before.timerTheme)
    expect(after.integrationMode).toBe(before.integrationMode)
    expect(after.soundscape).toBe(before.soundscape)
    expect(after.lowPolyQuality).toBe(before.lowPolyQuality)
    expect(updateWorldSettings(userId, {}).viewMode).toBe('third_person')
  })

  it('calm sky defaults off and saves (spec 07/MKT-39603)', () => {
    const userId = 'calm-user-' + Math.random().toString(36).slice(2)
    expect(getWorldSettings(userId).calmSky).toBe(false)
    expect(updateWorldSettings(userId, { calmSky: true }).calmSky).toBe(true)
    expect(getWorldSettings(userId).calmSky).toBe(true)
  })

  it('tree tint defaults to natural and saves (spec 07/MKT-40202)', () => {
    const userId = 'tint-user-' + Math.random().toString(36).slice(2)
    expect(getWorldSettings(userId).treeTint).toBe('')
    expect(updateWorldSettings(userId, { treeTint: '#e8909c' }).treeTint).toBe('#e8909c')
  })

  it('a purchase short of coins throws the numbers as data and writes nothing (MKT-38702)', () => {
    const userId = 'poor-user-' + Math.random().toString(36).slice(2)
    const item = getMarketCatalog().find((c) => c.category === 'accessory' && c.priceCoins > 0)!
    try {
      purchaseMarketItem(item.id, userId)
      throw new Error('should have refused')
    } catch (err) {
      expect(err).toBeInstanceOf(InsufficientCoinsError)
      const e = err as InsufficientCoinsError
      expect(e.balance).toBe(0)
      expect(e.required).toBe(item.priceCoins)
      expect(e.shortfall).toBe(item.priceCoins)
    }
    expect(getUserAvatar(userId).unlockedItems).not.toContain(item.id)
    expect(getCoinBalance(userId)).toBe(0)
  })
  it('pressing buy twice charges once (MKT-38701)', () => {
    const userId = 'twice-user-' + Math.random().toString(36).slice(2)
    const item = getMarketCatalog().find((c) => c.category === 'accessory' && c.priceCoins > 0)!
    recordCoinTransaction({ userId, amount: item.priceCoins * 3, reason: 'welcome_bonus' })
    purchaseMarketItem(item.id, userId)
    const after = getCoinBalance(userId)
    expect(() => purchaseMarketItem(item.id, userId)).toThrow('already unlocked')
    expect(getCoinBalance(userId)).toBe(after)
    expect(getUserAvatar(userId).unlockedItems.filter((x) => x === item.id)).toHaveLength(1)
  })

  it('the ledger reason list matches the core schema and refuses others (MKT-39203)', () => {
    expect([...COIN_REASONS]).toEqual([...coinTransactionReasonSchema.options])
    expect(() => recordCoinTransaction({ userId: LOCAL_LEARNER, amount: 1, reason: 'made_up' })).toThrow(
      'Unknown coin reason',
    )
  })
})
