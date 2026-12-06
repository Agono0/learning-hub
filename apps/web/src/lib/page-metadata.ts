import type { Metadata } from 'next'

/**
 * The metadata a page keeps when its title comes from the table.
 *
 * A page's own `title` is written before hydration, and `RouteTitle` only overwrites a title it
 * wrote, the app title or an empty one, so a literal `title` shadowed the translated one for good.
 * The description is the part that belongs to the page - the studios' read as their own copy - so
 * it stays and the title moves to `ROUTE_TITLE_KEYS` in route-titles.ts.
 *
 * Lives apart from route-titles.ts on purpose: a page imports this to keep its description, and
 * importing it from the title table put the whole table (about 12 KB minified) in the page's static
 * eager reach for nothing (#5091).
 */
export function pageMetadata(description?: string): Metadata {
  return description === undefined ? {} : { description }
}
