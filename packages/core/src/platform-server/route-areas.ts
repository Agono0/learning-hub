/**
 * The TD-11 area split, as rules (spec PLAT-1777).
 *
 * `apps/server/src/routes/index.ts` composes the area modules by concatenating
 * their `Route[]` tables in the order the monolith registered them. The split
 * is safe only while three things hold: every area actually contributes a
 * table, no two areas claim the same method and path, and the composition
 * lists each area once and nothing it does not have.
 *
 * None of that is checked by the compiler, because each table is a plain
 * array and the composition is a spread. A module that is written but never
 * imported silently drops its endpoints; a module imported twice duplicates
 * them, and the second copy can never run. These functions read the tables and
 * the composition and name the area that lost, so a shadow is attributable
 * rather than a mystery 404.
 *
 * The handlers stay in the server. `routing.ts` owns what a key is and how a
 * lookup resolves; this file owns which area owns which key.
 */

import { routeKey, type RouteLike } from './routing'

/** One area module's table, named the way the composition imports it. */
export interface AreaTable<T extends RouteLike = RouteLike> {
  area: string
  routes: readonly T[]
}

/** A key claimed by more than one area, with the area whose route runs first. */
export interface AreaShadow {
  key: string
  /** The area whose route wins, because it is concatenated first. */
  winner: string
  /** The areas whose identical route can never run. */
  shadowed: string[]
}

/** The keys one area claims. Matcher routes claim nothing, as in `routing.ts`. */
export function claimedKeys<T extends RouteLike>(table: AreaTable<T>): string[] {
  const keys: string[] = []
  for (const route of table.routes) {
    const key = routeKey(route)
    if (key) keys.push(key)
  }
  return keys
}

/**
 * Keys claimed by two or more areas, in the order the areas are composed.
 *
 * Within one table the duplicate is a mistake in that table; across tables it
 * is a split that went wrong, and the losing area is the one to look at. The
 * first area in composition order keeps the route, because dispatch is a
 * linear scan.
 */
export function crossAreaShadows<T extends RouteLike>(
  tables: readonly AreaTable<T>[],
): AreaShadow[] {
  const owners = new Map<string, Set<string>>()
  for (const table of tables) {
    for (const key of claimedKeys(table)) {
      const set = owners.get(key) ?? new Set<string>()
      set.add(table.area)
      owners.set(key, set)
    }
  }

  const shadows: AreaShadow[] = []
  for (const [key, areas] of owners) {
    if (areas.size < 2) continue
    const [winner, ...rest] = [...areas]
    shadows.push({ key, winner: winner!, shadowed: rest })
  }
  return shadows
}

/**
 * Areas whose table is empty. A split module with no routes serves nothing, and
 * the composition spreading it adds nothing; an area with only matcher routes
 * is not empty, because it answers requests even though it claims no exact key.
 */
export function emptyAreas<T extends RouteLike>(tables: readonly AreaTable<T>[]): string[] {
  return tables.filter((table) => table.routes.length === 0).map((table) => table.area)
}

/** How the composition and the tables disagree. */
export interface CompositionGaps {
  /** Areas with a table that the composition never spreads. */
  missing: string[]
  /** Names the composition spreads that have no table here. */
  unknown: string[]
  /** Names the composition spreads more than once. */
  repeated: string[]
}

/**
 * Compare the composition's import list against the tables it should cover.
 *
 * `missing` is the quiet one: a module that exists, passes its own tests and is
 * never imported answers 404 for every route it defines, and nothing in the
 * build complains.
 */
export function compositionGaps<T extends RouteLike>(
  tables: readonly AreaTable<T>[],
  composed: readonly string[],
): CompositionGaps {
  const declared = new Set(tables.map((table) => table.area))
  const seen = new Set<string>()
  const repeated = new Set<string>()
  const unknown: string[] = []

  for (const name of composed) {
    if (!declared.has(name)) unknown.push(name)
    if (seen.has(name)) repeated.add(name)
    seen.add(name)
  }

  return {
    missing: [...declared].filter((name) => !seen.has(name)),
    unknown,
    repeated: [...repeated],
  }
}

/** Route counts per area, for a status line or a test that pins the split's shape. */
export function areaSizes<T extends RouteLike>(
  tables: readonly AreaTable<T>[],
): { area: string; routes: number }[] {
  return tables.map((table) => ({ area: table.area, routes: claimedKeys(table).length }))
}
