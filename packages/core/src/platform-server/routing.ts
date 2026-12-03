/**
 * The headless server's route table, as rules (spec PLAT-1775).
 *
 * `apps/server/src/routes/index.ts` concatenates the area modules' tables in
 * registration order and dispatches with a linear scan: the first route whose
 * method matches and whose path (or matcher) matches wins, and anything else is
 * a 404. Two area modules can therefore shadow each other by claiming the same
 * method and path, and nothing in the build notices, because the table is a
 * plain array of objects.
 *
 * These are the rules over a plain table: what a key is, which keys are
 * claimed twice, and how a lookup resolves. The handlers stay in the server.
 */

/**
 * The methods a table entry may claim. The headless server registers GET and
 * POST only; the app's own registry also uses PUT, PATCH and DELETE, and the
 * lookup rule is the same for all of them, so the type names the whole set
 * rather than making a second rule for the other three.
 */
export type RouteMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface RouteLike {
  method: RouteMethod
  /** Exact path, when the route matches by string. */
  path?: string
  /** Custom matcher, when the route matches by pattern. */
  match?: (url: URL) => boolean
}

export interface RouteMatch<T extends RouteLike> {
  kind: 'match'
  route: T
  /** Index in the table, which is also the precedence order. */
  index: number
}

export interface RouteMiss {
  kind: 'not-found'
  method: string
  pathname: string
}

export type RouteLookup<T extends RouteLike> = RouteMatch<T> | RouteMiss

/** The key a path route claims: method plus exact path. Matcher routes claim nothing. */
export function routeKey(route: RouteLike): string | null {
  if (!route.path) return null
  return `${route.method} ${route.path}`
}

/**
 * Keys claimed by more than one route, in first-claim order.
 *
 * A duplicate is a shadow, not a merge: the later route can never run, which is
 * how a whole endpoint disappears in a refactor that splits a monolith.
 */
export function duplicateRouteKeys(routes: readonly RouteLike[]): string[] {
  const seen = new Map<string, number>()
  const duplicates: string[] = []
  for (const route of routes) {
    const key = routeKey(route)
    if (!key) continue
    const count = (seen.get(key) ?? 0) + 1
    seen.set(key, count)
    if (count === 2) duplicates.push(key)
  }
  return duplicates
}

/** Counts by method, for a status line or a test that pins the surface size. */
export function routeCounts(routes: readonly RouteLike[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const route of routes) counts[route.method] = (counts[route.method] ?? 0) + 1
  return counts
}

/**
 * Resolve a request the way the dispatcher does: first match wins, method is
 * compared exactly, and a route with `match` is tried before falling through.
 */
export function findRoute<T extends RouteLike>(
  routes: readonly T[],
  method: string,
  url: URL,
): RouteLookup<T> {
  const wanted = method.toUpperCase()
  for (let index = 0; index < routes.length; index++) {
    const route = routes[index]!
    if (route.method !== wanted) continue
    const matches = route.match ? route.match(url) : route.path === url.pathname
    if (matches) return { kind: 'match', route, index }
  }
  return { kind: 'not-found', method: wanted, pathname: url.pathname }
}

/**
 * The 404 line the dispatcher writes. Kept here so the message shape is a rule
 * rather than a string literal inside a handler: it names the method and the
 * pathname, and never the query, which can carry a token.
 */
export function notFoundMessage(method: string, url: URL): string {
  return `Not found: ${method.toUpperCase()} ${url.pathname}`
}
