/**
 * The route manifest: the server's surface as data (spec PLAT-1775).
 *
 * A route table is a list of objects with handlers in it, which is fine for the
 * dispatcher and useless for anything that wants to describe the surface: a
 * status page, a parity check, a client generator. This turns the table into a
 * manifest without the handlers, and marks what each entry costs a caller: the
 * liveness probe is the one route served without a token, and everything else
 * needs one when a token is configured.
 */

import { LIVENESS_PATH } from './guard'
import { type RouteLike } from './routing'

export interface ManifestEntry {
  method: string
  /** Exact path, or null for a matcher route, which cannot be listed. */
  path: string | null
  /** True for the unauthenticated liveness probe. */
  unauthenticated: boolean
}

export interface RouteManifest {
  entries: ManifestEntry[]
  /** Matcher routes, which have no path to publish. */
  matcherCount: number
  counts: Record<string, number>
}

/**
 * Build the manifest.
 *
 * Matcher routes are counted rather than listed: their shape is a function, and
 * publishing it would mean publishing the function. That gap is the reason the
 * manifest is not a complete description of the surface, and it is stated here
 * rather than left for a reader to discover.
 */
export function routeManifest(routes: readonly RouteLike[]): RouteManifest {
  const entries: ManifestEntry[] = []
  let matcherCount = 0
  const counts: Record<string, number> = {}
  for (const route of routes) {
    counts[route.method] = (counts[route.method] ?? 0) + 1
    if (!route.path) {
      matcherCount++
      continue
    }
    entries.push({
      method: route.method,
      path: route.path,
      unauthenticated: route.method === 'GET' && route.path === LIVENESS_PATH,
    })
  }
  entries.sort(
    (a, b) => (a.path ?? '').localeCompare(b.path ?? '') || a.method.localeCompare(b.method),
  )
  return { entries, matcherCount, counts }
}

/** The manifest as the list of keys a parity check compares. */
export function manifestKeys(manifest: RouteManifest): string[] {
  return manifest.entries.map((entry) => `${entry.method} ${entry.path}`)
}

/** Routes a caller needs a token for, given whether a token is configured. */
export function authenticatedPaths(manifest: RouteManifest, tokenConfigured: boolean): string[] {
  if (!tokenConfigured) return []
  return manifest.entries.filter((entry) => !entry.unauthenticated).map((entry) => entry.path ?? '')
}
