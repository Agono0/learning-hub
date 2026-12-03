/** Today screen regions (DSG-800). */
import { describe, expect, it } from 'vitest'
import {
  HERO_SETTINGS,
  HERO_SKELETON_HEIGHT,
  RAIL_COLLAPSE_BELOW,
  RAIL_MAX,
  heroConfig,
  planRegions,
  railSide,
} from '../src/designer/regions'

const placements = [
  { id: 'due', region: 'grid' as const },
  { id: 'streak', region: 'grid' as const },
  { id: 'review', region: 'rail' as const },
  { id: 'agenda', region: 'rail' as const },
]

describe('regions', () => {
  it('keeps the hero fixed with a limited setting set', () => {
    const plan = planRegions(placements, { width: 1400 })
    expect(plan.hero).toEqual({
      removable: false,
      settings: [...HERO_SETTINGS],
      skeletonHeight: HERO_SKELETON_HEIGHT,
    })
    expect(heroConfig({ greeting: true, dateFormat: 'short', theme: 'dark' })).toEqual({
      removable: false,
      greeting: true,
      dateFormat: 'short',
    })
    expect(heroConfig({ greeting: 'yes' as unknown as boolean }).greeting).toBe(false)
  })

  it('splits the grid and the rail, and caps the rail at four', () => {
    const wide = planRegions(placements, { width: RAIL_COLLAPSE_BELOW })
    expect(wide.grid).toEqual(['due', 'streak'])
    expect(wide.rail).toEqual(['review', 'agenda'])
    const many = planRegions(
      Array.from({ length: RAIL_MAX + 2 }, (_, i) => ({ id: `r${i}`, region: 'rail' as const })),
      { width: 1400 },
    )
    expect(many.rail).toHaveLength(RAIL_MAX)
    expect(many.railOverflow).toEqual(['r4', 'r5'])
  })

  it('collapses the rail under the grid below 1100 and keeps the order deterministic', () => {
    const narrow = planRegions(placements, { width: RAIL_COLLAPSE_BELOW - 1 })
    expect(narrow.railCollapsed).toBe(true)
    expect(narrow.rail).toEqual([])
    expect(narrow.order).toEqual(['due', 'streak', 'review', 'agenda'])
    expect(planRegions(placements, { width: 390 }).order).toEqual([
      'due',
      'streak',
      'review',
      'agenda',
    ])
  })

  it('reports an empty grid so the empty state shows below the hero', () => {
    expect(planRegions([{ id: 'review', region: 'rail' }], { width: 1400 }).emptyGrid).toBe(true)
    expect(planRegions(placements, { width: 1400 }).emptyGrid).toBe(false)
  })

  it('puts the rail on the reading end in both directions', () => {
    expect(railSide('ltr')).toBe('right')
    expect(railSide('rtl')).toBe('left')
  })
})
