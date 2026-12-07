import type { Metadata } from 'next'

/**
 * The `description` half of a route's metadata, and nothing else.
 *
 * It lives apart from `route-titles` on purpose. That module carries the whole route-title table -
 * every route's title key, ~17 KB of source - and a page that only wants a description imported all
 * of it, because both lived in one file. Nine pages do exactly that, so the table was read on
 * routes that never look at it (#4873).
 */
export function pageMetadata(description?: string): Metadata {
  return description === undefined ? {} : { description }
}
