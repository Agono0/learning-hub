// From the module that defines it, not the `@learning-hub/core/blocks` barrel: the barrel builds the
// block registry on import, and this guard is all `/sources` needs (scripts/check-route-bytes.mjs).
import { safeHref } from '@learning-hub/core/blocks/links'

/**
 * The href a saved source may be rendered with, or null when the app must not make it clickable.
 *
 * A capture source's `url` is free text: `/api/capture/sources` takes any string up to 2000
 * characters and the markdown branch of `/api/reading/ingest` takes any string up to 500, so the
 * value that reaches a row on `/sources` can carry any scheme. Handing the raw value to an anchor
 * made a stored `javascript:` or `data:` value a live link. This is the repo's own guard
 * (`safeHref`: http(s), a real host, trimmed) applied on the way out, so every writer is covered at
 * the point where the value becomes clickable rather than only where it is written.
 */
export function sourceHref(url: string | null | undefined): string | null {
  // A saved source's url may carry stray padding from a paste. safeHref refuses a padded value as
  // words, so trim first: the trimmed value goes through every check safeHref makes.
  return safeHref(url?.trim())
}
