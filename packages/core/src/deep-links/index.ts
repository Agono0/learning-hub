/**
 * @file index.ts
 * @description One link shape for every surface (spec 16.12 DPL-001).
 *
 * A notification, an email and a share sheet all point at the same thing, and if each one invents its
 * own shape then three places have to agree about routes and none of them does. One builder means the
 * shape is decided once, and a link works before the app is installed because it is an ordinary https
 * link on our own host.
 *
 * The base is passed in rather than baked in: the app already has an owner for the server address
 * (`DEFAULT_ONLINE_SERVER` in `packages/db/src/repos/online.ts`), and a second copy of the host inside
 * core would be a value that drifts. The path carries the target and nothing else: no user id, no
 * email, no token, which is a property of the shape rather than a review step.
 *
 * This is not the internal page-link owner. `packages/core/src/links/` (ambiguity and unlinked scan)
 * is about links written inside a page; this module is about links arriving from outside the app.
 */

import { LINK_KINDS, LINK_ROUTES, routeFor, type LinkKind } from './map'

/** What a link points at. The id is the item's own id, never a person's. */
export interface LinkTarget {
  kind: LinkKind
  /** The item's id, or the settings section when the kind is `settings`. */
  id: string
}

/** Builds the one canonical link for a target (rules 1, 3 and 6). */
export function buildLink(base: string, target: LinkTarget): string {
  const route = routeFor(target.kind, target.id)
  if (route === null) throw new Error(`unknown link kind: ${target.kind}`)
  return `${base.replace(/\/+$/, '')}${route}`
}

/**
 * Reads a link back into a target, or null when it is not one of ours (rule 1).
 *
 * Parsing is deliberately strict: the host must match the base the app was given, and the path must
 * match a route in the map, so a lookalike host cannot borrow our link shape.
 */
export function parseLink(base: string, url: string): LinkTarget | null {
  let parsed: URL
  let baseParsed: URL
  try {
    parsed = new URL(url)
    baseParsed = new URL(base)
  } catch {
    return null
  }
  if (parsed.host !== baseParsed.host) return null
  const path = parsed.pathname.replace(/\/+$/, '') || '/'
  // Match against the route table rather than the kind names, because the map decides the shape and a
  // route like `/pages/:id` does not spell its kind the same way the kind is spelled in code.
  for (const kind of LINK_KINDS) {
    const route = LINK_ROUTES[kind]
    const parts = route.split('/').filter(Boolean)
    const segments = path.split('/').filter(Boolean)
    if (parts.length !== segments.length) continue
    let matched = true
    let id = ''
    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i]!
      const segment = segments[i]!
      if (part === ':id') id = decodeURIComponent(segment)
      else if (part !== segment) {
        matched = false
        break
      }
    }
    if (matched) return { kind, id }
  }
  return null
}

/**
 * True when a link carries something about a person (rule 3): an email address, a token or user id in
 * the path or the query. A link is shared, forwarded and logged, so this is a check worth failing on.
 */
export function carriesIdentifiers(url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return true
  }
  const haystack = `${parsed.pathname} ${parsed.search}`.toLowerCase()
  if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(haystack)) return true
  if (/(token|secret|key|password|user_?id|uid|email)=/.test(haystack)) return true
  return parsed.search.length > 0
}
