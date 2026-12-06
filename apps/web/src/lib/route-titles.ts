/**
 * Document titles per route (spec 16.82 PGT-001, WCAG 2.4.2). Most pages are client components and
 * cannot export Next.js `metadata`, so one client leaf (`RouteTitle`) reads this table. Titles are
 * catalog keys, so they follow the interface language (EN and AR).
 *
 * A route that is not here must be in EXCLUDED_ROUTES with a reason, or export its own `metadata`.
 * The guard test fails on any page.tsx route that is in neither place.
 */

export const APP_TITLE = 'Learning HUB'

/** Longest document title the spec allows (PGT-001 rule 4). */
export const MAX_TITLE_LENGTH = 60

/**
 * Routes that export their own Next.js `metadata` and keep it.
 *
 * Empty: every route takes its document title from {@link ROUTE_TITLE_KEYS} now, and the seven that
 * used to keep their own - the four studios, review ahead, course dependencies and the account
 * screen - keep only their `description`, through {@link pageMetadata}. A static `title` in a page's
 * metadata is set before hydration, and `shouldWriteTitle` then refuses the translated one, so the
 * tab kept an English literal for a reader in any language.
 */
export const OWN_METADATA_ROUTES: readonly string[] = []

function normalize(pathname: string): string {
  const p = pathname.split('?')[0]!.split('#')[0]!
  return p.length > 1 ? p.replace(/\/+$/, '') : p
}

/** Catalog key for a pathname, or null when the route has no table entry. */
export function routeTitleKey(pathname: string): string | null {
  return ROUTE_TITLE_KEYS[normalize(pathname)] ?? null
}

/** "Page name | Learning HUB", page name first, cut so the whole title stays within the limit. */
export function formatDocumentTitle(name: string): string {
  const suffix = ` | ${APP_TITLE}`
  const trimmed = name.trim()
  if (trimmed === '') return APP_TITLE
  const room = MAX_TITLE_LENGTH - suffix.length
  const head = trimmed.length > room ? `${trimmed.slice(0, room - 1)}…` : trimmed
  return head + suffix
}

/**
 * Whether RouteTitle may write document.title now. `useTrackedTitle` owns the title while a task is
 * tracked, so a title that is neither the app default nor the one we wrote last belongs to someone
 * else and is left alone.
 */
export function shouldWriteTitle(current: string, lastWritten: string | null): boolean {
  return current === APP_TITLE || current === lastWritten || current === ''
}

/**
 * The table lives in its own module (#4873 shape 2) so a page that only needs `pageMetadata` does
 * not pull 200 other routes' titles into its bundle. Re-exported here so the nav, `RouteTitle` and
 * the guard test keep one import and one source of strings.
 */
import { ROUTE_TITLE_KEYS } from './route-titles-keys'
export { ROUTE_TITLE_KEYS, EXCLUDED_ROUTES } from './route-titles-keys'
export { pageMetadata } from './route-titles-metadata'
