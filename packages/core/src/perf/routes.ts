/**
 * Which surface a route belongs to (SPD-003: the budget is stated per surface).
 *
 * The classifier is deliberately dumb and deterministic: normalize the path, then take the longest
 * matching prefix on a segment boundary. No regex list, no route table to keep in sync with the app
 * directory — a new page under `/decks/…` is a study surface the day it exists, and a page nobody
 * classified falls to the default class with a reason that says so.
 *
 * Segment boundaries matter. `/review` must classify `/review/session`, and must not classify
 * `/reviewers` or `/reviewsomething`, which is the bug a naive `startsWith` ships.
 */
import { BUDGET_TABLE, budgetFor, type SurfaceBudget, type SurfaceId } from './budgets'

export interface Classification {
  readonly path: string
  readonly surface: SurfaceId
  /** The prefix that matched, or null when the route fell to the default class. */
  readonly matchedPrefix: string | null
  /** True when no prefix matched and the default class was used. */
  readonly isDefault: boolean
  readonly budget: SurfaceBudget
}

/**
 * Normalize a route path: no query, no hash, no trailing slash, always leading with `/`.
 * `''` and `'/'` both become `'/'`.
 */
export function normalizeRoute(input: string): string {
  let path = input.trim()
  const cut = path.search(/[?#]/)
  if (cut >= 0) path = path.slice(0, cut)
  if (!path.startsWith('/')) path = `/${path}`
  while (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1)
  return path === '' ? '/' : path
}

function matchesPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`)
}

/** Classify a route path against the budget table. Longest prefix wins; ties are a table error. */
export function classifyRoute(input: string): Classification {
  const path = normalizeRoute(input)
  let best: { prefix: string; surface: SurfaceId } | null = null
  for (const entry of BUDGET_TABLE.classes) {
    for (const prefix of entry.prefixes) {
      if (!matchesPrefix(path, prefix)) continue
      if (!best || prefix.length > best.prefix.length) best = { prefix, surface: entry.id }
    }
  }
  if (best) {
    return {
      path,
      surface: best.surface,
      matchedPrefix: best.prefix,
      isDefault: false,
      budget: budgetFor(best.surface),
    }
  }
  const fallback = BUDGET_TABLE.defaultClass
  return {
    path,
    surface: fallback,
    matchedPrefix: null,
    isDefault: true,
    budget: budgetFor(fallback),
  }
}

/**
 * The API surface is not a page and has no initial JavaScript. The checker uses this to skip it, and
 * the screen uses it to say so rather than showing a page budget for a route handler.
 */
export function isApiPath(input: string): boolean {
  const path = normalizeRoute(input)
  return path === '/api' || path.startsWith('/api/')
}
