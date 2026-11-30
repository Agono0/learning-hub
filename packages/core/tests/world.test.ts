import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MARKET_CATALOG,
  effectiveIntegrationMode,
  GENESIS_LEDGER_HASH,
  calculateHourglassProgress,
  calculateTreeGrowth,
  computeLedgerSignature,
  DECOR_MIN_GAP,
  getDecorPlacement,
  getDecorPlacements,
  plotSpiralPosition,
  inPlotKeepOut,
  normalizeTreeTint,
  parseHexColor,
  tintHex,
  TREE_TINTS,
  marketItemSchema,
  sha256Hex,
  verifyFocusSessionForCoins,
  verifyLedgerChain,
  verifyReviewForCoins,
} from '../src/world/index'

describe('Core World & Economy Engine', () => {
  describe('Study Review Verification (Anti-Cheat)', () => {
    it('rejects reviews that are completed unnaturally fast (< 1.5s)', () => {
      const result = verifyReviewForCoins({
        cardId: 101,
        elapsedMs: 800,
        rating: 3,
      })
      expect(result.valid).toBe(false)
      expect(result.coinsAwarded).toBe(0)
      expect(result.reason).toContain('too fast')
    })

    it('awards 2 coins for verified Good reviews and 3 for Easy reviews', () => {
      const good = verifyReviewForCoins({
        cardId: 101,
        elapsedMs: 2500,
        rating: 3,
      })
      expect(good.valid).toBe(true)
      expect(good.coinsAwarded).toBe(2)

      const easy = verifyReviewForCoins({
        cardId: 102,
        elapsedMs: 1800,
        rating: 4,
      })
      expect(easy.valid).toBe(true)
      expect(easy.coinsAwarded).toBe(3)
    })

    it('enforces 5-minute rolling rate limits against automated farming', () => {
      const capped = verifyReviewForCoins({
        cardId: 103,
        elapsedMs: 2000,
        rating: 3,
        recentReviewCoins5m: 35,
      })
      expect(capped.valid).toBe(false)
      expect(capped.coinsAwarded).toBe(0)
      expect(capped.reason).toContain('Rate limit')
    })
  })

  describe('Focus Session Verification', () => {
    it('rejects sessions that were prematurely aborted or exited', () => {
      const aborted = verifyFocusSessionForCoins({
        plannedMinutes: 25,
        actualSeconds: 600,
        heartbeatsCount: 8,
        completedWithoutExit: false,
      })
      expect(aborted.valid).toBe(false)
      expect(aborted.coinsAwarded).toBe(0)
    })

    it('awards 30 coins for verified 25-minute Pomodoro completion with heartbeats', () => {
      const pomodoro = verifyFocusSessionForCoins({
        plannedMinutes: 25,
        actualSeconds: 1500,
        heartbeatsCount: 20,
        completedWithoutExit: true,
      })
      expect(pomodoro.valid).toBe(true)
      expect(pomodoro.coinsAwarded).toBe(30) // 25 + 5 bonus
    })

    it('rejects sessions lacking required client heartbeats (anti-background spoofing)', () => {
      const noHeartbeats = verifyFocusSessionForCoins({
        plannedMinutes: 25,
        actualSeconds: 1500,
        heartbeatsCount: 2, // expected >= 20
        completedWithoutExit: true,
      })
      expect(noHeartbeats.valid).toBe(false)
      expect(noHeartbeats.coinsAwarded).toBe(0)
      expect(noHeartbeats.reason).toContain('heartbeats')
    })
  })

  describe('Cryptographic Ledger Hash Chaining', () => {
    it('generates deterministic SHA-256 signatures', () => {
      const hash1 = sha256Hex('learning-hub-test')
      const hash2 = sha256Hex('learning-hub-test')
      expect(hash1).toBe(hash2)
      expect(hash1).toHaveLength(64)
    })

    it('validates an untampered coin ledger chain', () => {
      const tx1 = {
        userId: 'u1',
        amount: 50,
        balanceAfter: 50,
        reason: 'welcome_bonus',
        referenceId: null,
        createdAt: '2026-11-06T10:00:00Z',
      }
      const sig1 = computeLedgerSignature(GENESIS_LEDGER_HASH, tx1)

      const tx2 = {
        userId: 'u1',
        amount: 25,
        balanceAfter: 75,
        reason: 'verified_focus_block',
        referenceId: 'session_1',
        createdAt: '2026-11-06T10:30:00Z',
      }
      const sig2 = computeLedgerSignature(sig1, tx2)

      const chain = [
        { ...tx1, signature: sig1 },
        { ...tx2, signature: sig2 },
      ]

      const check = verifyLedgerChain(chain)
      expect(check.valid).toBe(true)
    })

    it('detects tampering if amount or reason was altered in the ledger', () => {
      const tx1 = {
        userId: 'u1',
        amount: 50,
        balanceAfter: 50,
        reason: 'welcome_bonus',
        referenceId: null,
        createdAt: '2026-11-06T10:00:00Z',
      }
      const sig1 = computeLedgerSignature(GENESIS_LEDGER_HASH, tx1)

      const tx2 = {
        userId: 'u1',
        amount: 25,
        balanceAfter: 75,
        reason: 'verified_focus_block',
        referenceId: 'session_1',
        createdAt: '2026-11-06T10:30:00Z',
      }
      const sig2 = computeLedgerSignature(sig1, tx2)

      // Tampered chain: changed amount from 25 to 5000
      const tampered = [
        { ...tx1, signature: sig1 },
        { ...tx2, amount: 5000, signature: sig2 },
      ]

      const check = verifyLedgerChain(tampered)
      expect(check.valid).toBe(false)
      expect(check.brokenAtId).toBe(1)
    })
  })

  describe('Marketplace Catalog & Procedural Mechanics', () => {
    it('contains all valid market items according to marketItemSchema', () => {
      expect(DEFAULT_MARKET_CATALOG.length).toBeGreaterThan(15)
      for (const item of DEFAULT_MARKET_CATALOG) {
        expect(() => marketItemSchema.parse(item)).not.toThrow()
      }
    })

    it('interpolates tree growth and hourglass parameters smoothly across 0..1', () => {
      const start = calculateTreeGrowth(0.0)
      const mid = calculateTreeGrowth(0.5)
      const end = calculateTreeGrowth(1.0)

      expect(start.scale).toBeLessThan(mid.scale)
      expect(mid.scale).toBeLessThan(end.scale)

      const hgStart = calculateHourglassProgress(0.0)
      const hgEnd = calculateHourglassProgress(1.0)
      expect(hgStart.topSandRatio).toBe(1)
      expect(hgStart.bottomSandRatio).toBe(0)
      expect(hgEnd.topSandRatio).toBe(0)
      expect(hgEnd.bottomSandRatio).toBe(1)
    })

    it('includes companion and decor categories with unique ids', () => {
      const ids = new Set(DEFAULT_MARKET_CATALOG.map((i) => i.id))
      expect(ids.size).toBe(DEFAULT_MARKET_CATALOG.length)
      for (const category of ['companion', 'decor'] as const) {
        const items = DEFAULT_MARKET_CATALOG.filter((i) => i.category === category)
        expect(items.length).toBeGreaterThanOrEqual(6)
        for (const item of items) {
          expect(item.isDefault).toBe(false)
          expect(item.priceCoins).toBeGreaterThan(0)
        }
      }
    })

    it('places decor deterministically on the island ring, clear of protected zones', () => {
      const decorIds = DEFAULT_MARKET_CATALOG.filter((i) => i.category === 'decor').map((i) => i.id)
      const placements = decorIds.map((id) => ({ id, ...getDecorPlacement(id) }))

      for (const p of placements) {
        expect(getDecorPlacement(p.id)).toEqual({ x: p.x, z: p.z, rotationY: p.rotationY })
        const dist = Math.sqrt(p.x * p.x + p.z * p.z)
        expect(dist).toBeGreaterThanOrEqual(6) // clear of the pedestal
        expect(dist).toBeLessThanOrEqual(19) // inside the grass radius
      }

      // No two decor items may collide with each other.
      for (let i = 0; i < placements.length; i++) {
        for (let j = i + 1; j < placements.length; j++) {
          const a = placements[i]
          const b = placements[j]
          const d = Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2)
          expect(d).toBeGreaterThan(2)
        }
      }
    })
  })
})

describe('getDecorPlacements (spec 07/MKT-40303)', () => {
  const ids = [
    'decor_lantern_post',
    'decor_bench',
    'decor_well',
    'decor_gazebo',
    'decor_fountain',
    'decor_campfire',
    'decor_banner',
    'decor_statue',
    'decor_garden',
    'decor_arch',
  ]
  it('never overlaps and is independent of input order', () => {
    const a = getDecorPlacements(ids)
    const b = getDecorPlacements([...ids].reverse())
    const pts = [...a.entries()]
    for (let i = 0; i < pts.length; i++) {
      expect(b.get(pts[i][0])).toEqual(pts[i][1])
      for (let j = i + 1; j < pts.length; j++) {
        expect(
          Math.hypot(pts[i][1].x - pts[j][1].x, pts[i][1].z - pts[j][1].z),
        ).toBeGreaterThanOrEqual(DECOR_MIN_GAP)
      }
    }
  })
  it('keeps a lone item on its own deterministic spot', () => {
    expect(getDecorPlacements(['decor_bench']).get('decor_bench')).toEqual(
      getDecorPlacement('decor_bench'),
    )
  })
})

describe('focus claim ceilings (spec 07/MKT-39200)', () => {
  it('refuses a claim of 100000 minutes', () => {
    const r = verifyFocusSessionForCoins({
      plannedMinutes: 100000,
      actualSeconds: 6_000_000,
      heartbeatsCount: 100000,
      completedWithoutExit: true,
    })
    expect(r.valid).toBe(false)
    expect(r.coinsAwarded).toBe(0)
  })
  it('refuses time far past the plan and heartbeats the clock cannot hold', () => {
    const long = verifyFocusSessionForCoins({
      plannedMinutes: 25,
      actualSeconds: 25 * 60 * 3,
      heartbeatsCount: 75,
      completedWithoutExit: true,
    })
    expect(long.valid).toBe(false)
    const hb = verifyFocusSessionForCoins({
      plannedMinutes: 25,
      actualSeconds: 1500,
      heartbeatsCount: 500,
      completedWithoutExit: true,
    })
    expect(hb.valid).toBe(false)
  })
  it('still pays an honest 25 minute block with the page heartbeat of one per minute', () => {
    const r = verifyFocusSessionForCoins({
      plannedMinutes: 25,
      actualSeconds: 1500,
      heartbeatsCount: 24,
      completedWithoutExit: true,
    })
    expect(r.valid).toBe(true)
    expect(r.coinsAwarded).toBe(30)
  })
})

describe('plotSpiralPosition (spec 07/MKT-39403)', () => {
  it('gives 60 trees 60 different spots, none past the grass', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const p = plotSpiralPosition(i)
      seen.add(`${p.x.toFixed(3)},${p.z.toFixed(3)}`)
      expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(19)
    }
    expect(seen.size).toBe(60)
  })
  it('60 trees stand clear of the pond and the posts and of each other (MKT-40204)', () => {
    const pts = Array.from({ length: 60 }, (_, i) => plotSpiralPosition(i))
    for (const p of pts) expect(inPlotKeepOut(p.x, p.z)).toBe(false)
    let nearest = Infinity
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++)
        nearest = Math.min(nearest, Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z))
    expect(nearest).toBeGreaterThan(1.5)
  })
  it('keeps the first spots as the route had them', () => {
    expect(plotSpiralPosition(0)).toEqual({ x: 4, z: 0 })
  })
})

describe('integration surface (spec 07/MKT-39300)', () => {
  it('falls back to the dedicated page for a choice that is not built', () => {
    expect(effectiveIntegrationMode('hud_modal')).toBe('dedicated')
    expect(effectiveIntegrationMode('focus_embedded')).toBe('dedicated')
    expect(effectiveIntegrationMode('dedicated')).toBe('dedicated')
    expect(effectiveIntegrationMode(undefined)).toBe('dedicated')
  })
})

describe('tree species agree (spec 07/MKT-40203 rule 7)', () => {
  it('every catalog tree has a case in the scene switch', async () => {
    const { readFileSync } = await import('node:fs')
    const { join } = await import('node:path')
    const src = readFileSync(
      join(__dirname, '../../../apps/web/src/lib/three/LowPolyTree.ts'),
      'utf8',
    )
    for (const item of DEFAULT_MARKET_CATALOG.filter((i) => i.category === 'tree')) {
      expect(src.includes(`'${item.id}'`)).toBe(true)
    }
  })
})

describe('tree tint (spec 07/MKT-40202)', () => {
  it('reads six hex digits only and falls back otherwise', () => {
    expect(parseHexColor('#e8909c', 1)).toBe(0xe8909c)
    expect(parseHexColor('12zz', 1)).toBe(1)
    expect(parseHexColor('#fff', 1)).toBe(1)
    expect(parseHexColor('', 1)).toBe(1)
  })
  it('tints by a multiplier and clamps it', () => {
    expect(tintHex(0xffffff, 1)).toBe(0xffffff)
    expect(tintHex(0xffffff, 0.5)).toBe(0x808080)
    expect(tintHex(0x102030, 2)).toBe(0x102030)
  })
  it('keeps a listed tint and turns anything else into natural', () => {
    expect(normalizeTreeTint(TREE_TINTS[1].hex)).toBe(TREE_TINTS[1].hex)
    expect(normalizeTreeTint('#123456')).toBe('')
    expect(normalizeTreeTint(undefined)).toBe('')
  })
})
