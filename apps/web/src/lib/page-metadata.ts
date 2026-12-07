import type { Metadata } from 'next'

/**
 * The metadata a page keeps when its title comes from the route registry.
 *
 * A page's own `title` is written before hydration, and `RouteTitle` only overwrites a title it
 * wrote, the app title or an empty one, so a literal `title` shadowed the translated one for good.
 * The description is the part that belongs to the page, so it stays and the title moves to
 * {@link ROUTE_TITLE_KEYS} in `./route-titles`.
 *
 * This lives here, not in `route-titles`, because the table is 12.6 KB of route-to-key pairs and a
 * page that wants a description needs none of it (#4873). `route-titles` re-exports this, so a
 * caller that already imports the table keeps one import.
 */
export function pageMetadata(description?: string): Metadata {
  return description === undefined ? {} : { description }
}
