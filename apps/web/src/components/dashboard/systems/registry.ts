'use client'

/**
 * The registry of dashboard systems. Adding a fourth way to see Today is a module plus one line
 * here; the page reads this list and never names a system itself.
 */
import { CHOOSE } from './choose'
import { DECK } from './deck'
import { GRID } from './grid'
import { RAIL } from './rail'
import type { DashboardSystem } from './types'

export const DASHBOARD_SYSTEMS: readonly DashboardSystem[] = [CHOOSE, RAIL, DECK, GRID]

export const DEFAULT_SYSTEM_ID = CHOOSE.id

export function systemById(id: string | null | undefined): DashboardSystem {
  return DASHBOARD_SYSTEMS.find((s) => s.id === id) ?? CHOOSE
}

export function isSystemId(id: string): boolean {
  return DASHBOARD_SYSTEMS.some((s) => s.id === id)
}

/** Prefix every system-owned layout document carries, so the grid's own switcher can ignore them. */
export const SYSTEM_DOC_PREFIX = 'dashboard-'

export function arrangementDocId(systemId: string): string {
  return `${SYSTEM_DOC_PREFIX}${systemId}`
}
