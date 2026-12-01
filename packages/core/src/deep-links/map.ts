/**
 * @file map.ts
 * @description The route map a deep link resolves through, with a version (spec 16.12 DPL-006).
 *
 * A link sent in an email outlives the app that sent it. The map is therefore a contract: it says which
 * target kinds exist and which route each one lands on, and it carries a version so a later change is a
 * decision someone made rather than a route that quietly stopped working.
 */

/** Bumped when a route changes shape or a kind is removed (rule 1). */
export const LINK_MAP_VERSION = 1

/** Every kind of thing a link can point at. */
export type LinkKind = 'page' | 'card' | 'course' | 'settings'

/** The kinds the map knows, in the order they are documented. */
export const LINK_KINDS: readonly LinkKind[] = ['page', 'card', 'course', 'settings']

/** The route each kind lands on. `:id` is the target's own id, never a user id (rule 2). */
export const LINK_ROUTES: Readonly<Record<LinkKind, string>> = {
  page: '/pages/:id',
  card: '/cards/:id',
  course: '/courses/:id',
  settings: '/settings',
}

/** True when the map knows a kind, which is how an unknown target is caught before routing. */
export function knowsKind(kind: string): kind is LinkKind {
  return (LINK_KINDS as readonly string[]).includes(kind)
}

/** The route for a target id, or null when the map does not know the kind. */
export function routeFor(kind: string, id: string): string | null {
  if (!knowsKind(kind)) return null
  const route = LINK_ROUTES[kind]
  return route.includes(':id') ? route.replace(':id', encodeURIComponent(id)) : route
}
