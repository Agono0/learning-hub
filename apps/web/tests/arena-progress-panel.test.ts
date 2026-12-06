import { describe, expect, it } from 'vitest'
import { PRACTICE_RANKS } from '@learning-hub/core/arena/progression'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l10a-arena-economy.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l10a-arena-economy'
import {
  bestsLines,
  heatmapWeeks,
  rankCaption,
  tierLabel,
  type ProgressPayload,
} from '../src/components/arena/ArenaProgressPanel'
import { createAppTranslator } from '../src/lib/app-translator'

const rank = (over: Partial<ProgressPayload['rank']> = {}): ProgressPayload['rank'] => ({
  points: 80,
  tier: { key: 'squire', name: 'Squire', min: 60 },
  next: { key: 'knight', name: 'Knight', min: 200 },
  intoTier: 20,
  tierSpan: 140,
  progressPct: 14,
  ...over,
})

describe('rankCaption', () => {
  it('states points left to the next tier', () => {
    expect(rankCaption(rank())).toBe('80 practice points. 120 more to Knight.')
  })
  it('says so at the top of the ladder', () => {
    expect(rankCaption(rank({ next: null, points: 5000 }))).toBe(
      '5000 practice points. Top of the ladder.',
    )
  })
})

describe('heatmapWeeks', () => {
  const day = (date: string) => ({ date, runs: 0, level: 0 as const })
  it('returns nothing for no days', () => {
    expect(heatmapWeeks([])).toEqual([])
  })
  it('pads so the first column starts Monday', () => {
    // 2026-11-25 is a Wednesday: two leading blanks (Mon, Tue).
    const weeks = heatmapWeeks([day('2026-11-25'), day('2026-11-26')])
    expect(weeks).toHaveLength(1)
    expect(weeks[0]!.slice(0, 3)).toEqual([null, null, day('2026-11-25')])
  })
  it('does not pad a Monday start', () => {
    const weeks = heatmapWeeks([day('2026-11-23')])
    expect(weeks[0]![0]).toEqual(day('2026-11-23'))
  })
  it('chunks into weeks of 7', () => {
    const days = Array.from({ length: 14 }, (_, i) =>
      day(`2026-11-${String(23 + i > 30 ? 23 + i - 30 : 23 + i).padStart(2, '0')}`),
    )
    const weeks = heatmapWeeks(days)
    expect(weeks.every((w) => w.length <= 7)).toBe(true)
    expect(weeks.flat().filter(Boolean)).toHaveLength(14)
  })
})

describe('bestsLines', () => {
  it('skips records that are not set yet', () => {
    expect(
      bestsLines({
        bestScore: null,
        bestCombo: null,
        bestAccuracy: null,
        fastestPerCard: null,
        longestWinStreak: 0,
      }),
    ).toEqual([])
  })
  it('formats every record', () => {
    const lines = bestsLines({
      bestScore: { runId: 1, value: 900 },
      bestCombo: { runId: 2, value: 7 },
      bestAccuracy: { runId: 3, value: 0.925 },
      fastestPerCard: { runId: 4, value: 3450 },
      longestWinStreak: 4,
    })
    expect(lines).toEqual([
      ['Best score', '900'],
      ['Best combo', '7'],
      ['Best accuracy', '93%'],
      ['Fastest win pace', '3.5s per card'],
      ['Longest win streak', '4'],
    ])
  })
})

describe('tierLabel', () => {
  const enT = createAppTranslator('en', 'latn')
  const arT = createAppTranslator('ar', 'arab')

  it('names a tier from the lane, not from the server label', () => {
    expect(tierLabel({ key: 'archon', name: 'Archon' }, enT)).toBe(en['arena.progress.tier.archon'])
    expect(tierLabel({ key: 'archon', name: 'Archon' }, arT)).toBe(ar['arena.progress.tier.archon'])
  })

  it('keeps the server label for a tier the catalogue does not know', () => {
    expect(tierLabel({ key: 'mythic', name: 'Mythic' }, enT)).toBe('Mythic')
  })

  // The whole ladder, not the tiers a fixture happens to show: a tier that only appears at high
  // scores is the one nobody has looked at, and a missing key would print the English name there.
  it('names every tier the ladder can produce, in both locales', () => {
    for (const tier of PRACTICE_RANKS) {
      const key = `arena.progress.tier.${tier.key}`
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
      expect(tierLabel(tier, arT)).toBe(ar[key])
    }
  })

  it('reads the next tier name through the lane in the caption', () => {
    const arCaption = rankCaption(
      rank({
        points: 60,
        tier: { key: 'squire', name: 'Squire', min: 60 },
        next: { key: 'knight', name: 'Knight', min: 200 },
      }),
      arT,
    )
    expect(arCaption).toContain(ar['arena.progress.tier.knight']!)
    expect(arCaption).not.toContain('Knight')
  })
})
