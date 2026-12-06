import type { Metadata } from 'next'

/**
 * The page-metadata helper, in its own module so a page can take it without the title table.
 *
 * Split out of `route-titles.ts` (#4873 shape 2): the table is 17 KB of catalog keys for every
 * route, and a page that imported the module for this one function paid for all of it.
 */
/**
 * The metadata a page keeps when its title comes from the table.
 *
 * A page's own `title` is written before hydration, and `RouteTitle` only overwrites a title it
 * wrote, the app title or an empty one, so a literal `title` shadowed the translated one for good.
 * The description is the part that belongs to the page - the studios' read as their own copy - so
 * it stays and the title moves to {@link ROUTE_TITLE_KEYS}.
 */
export function pageMetadata(description?: string): Metadata {
  return description === undefined ? {} : { description }
}
