/**
 * Regions of a designed screen, starting with Today (DSG-800).
 *
 * Three regions: a hero band that is a fixed component and cannot be removed, a main grid, and a
 * side rail on wide screens that holds at most four placements and collapses under the grid below
 * 1100 px. On a phone the rail placements move to the end of the grid in rail order, so the order is
 * deterministic. A layout with no grid placements shows the empty state below the hero, never a
 * blank page.
 */

import { BREAKPOINTS } from './breakpoints'

export const SURFACE_REGIONS = ['hero', 'grid', 'rail'] as const
export type SurfaceRegion = (typeof SURFACE_REGIONS)[number]

/** The hero is not a placement: it is fixed, and only these settings are configurable (rule 1). */
export const HERO_SETTINGS = ['greeting', 'dateFormat'] as const
export type HeroSetting = (typeof HERO_SETTINGS)[number]

/** At most four placements in the rail (rule 2). */
export const RAIL_MAX = 4
/** The rail collapses under the grid below this width, which is the `lg` breakpoint (rule 2). */
export const RAIL_COLLAPSE_BELOW = BREAKPOINTS.lg
/** The hero loads independently and shows a skeleton of this fixed height (rule 6). */
export const HERO_SKELETON_HEIGHT = 96

export interface RegionPlacement {
  id: string
  region: 'grid' | 'rail'
}

export interface RegionPlan {
  hero: { removable: false; settings: readonly HeroSetting[]; skeletonHeight: number }
  grid: string[]
  rail: string[]
  /** True when the rail collapsed and its placements moved to the end of the grid. */
  railCollapsed: boolean
  /** Render order for a phone or a narrow column: grid first, then the rail in rail order. */
  order: string[]
  /** True when the grid is empty, so the caller shows the empty state below the hero (rule 5). */
  emptyGrid: boolean
  /** Rail overflow beyond the limit, so the caller can refuse or report it. */
  railOverflow: string[]
}

/** Region assignment comes from the layout document, so a widget can sit in either region (rule 7). */
export function planRegions(
  placements: readonly RegionPlacement[],
  options: { width: number; settings?: readonly string[] },
): RegionPlan {
  const grid = placements.filter((p) => p.region === 'grid').map((p) => p.id)
  const railAll = placements.filter((p) => p.region === 'rail').map((p) => p.id)
  const rail = railAll.slice(0, RAIL_MAX)
  const railOverflow = railAll.slice(RAIL_MAX)
  const railCollapsed = options.width < RAIL_COLLAPSE_BELOW
  const settings = (options.settings ?? HERO_SETTINGS).filter((s): s is HeroSetting =>
    (HERO_SETTINGS as readonly string[]).includes(s),
  )
  return {
    hero: { removable: false, settings, skeletonHeight: HERO_SKELETON_HEIGHT },
    grid,
    rail: railCollapsed ? [] : rail,
    railCollapsed,
    order: railCollapsed ? [...grid, ...rail] : [...grid, ...rail],
    emptyGrid: grid.length === 0,
    railOverflow,
  }
}

export interface HeroConfig {
  removable: false
  greeting: boolean
  dateFormat: string | null
}

/** Only the allowed hero settings survive; anything else is dropped rather than rendered (rule 1). */
export function heroConfig(input: {
  greeting?: boolean
  dateFormat?: string
  [key: string]: unknown
}): HeroConfig {
  return {
    removable: false,
    greeting: input.greeting === true,
    dateFormat: typeof input.dateFormat === 'string' ? input.dateFormat : null,
  }
}

/** The rail sits on the reading end in both directions: right in LTR, left in RTL. */
export function railSide(direction: 'ltr' | 'rtl'): 'right' | 'left' {
  return direction === 'rtl' ? 'left' : 'right'
}
