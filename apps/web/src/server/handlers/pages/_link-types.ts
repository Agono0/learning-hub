/**
 * Link types for a set of pages, keyed by the directed pair.
 *
 * The link index is derived from page bodies, so a type lives in the annotations of the page the
 * link is written in. Two surfaces need the same lookup (the path finder and the pair panel), so the
 * walk lives here instead of in each route.
 */
import { listLinkAnnotations } from '@learning-hub/db/repos/page-link-annotations'

export type LinkTypeMap = Map<string, string>

const pairKey = (from: string, to: string) => `${from}\u0000${to}`

/** Every annotated link of these pages, keyed by its directed pair. Unannotated links are absent. */
export function linkTypeMap(pageIds: Iterable<string>): LinkTypeMap {
  const map: LinkTypeMap = new Map()
  for (const pageId of pageIds) {
    for (const annotation of listLinkAnnotations(pageId)) {
      if (!annotation.targetPageId) continue
      map.set(pairKey(pageId, annotation.targetPageId), annotation.type)
    }
  }
  return map
}

/**
 * The type of one step. A step followed against its direction asks for the type of the link that
 * was written the other way round, which is the one the annotation stores.
 */
export function typeOfStep(
  map: LinkTypeMap,
  from: string,
  to: string,
  reversed = false,
): string | null {
  return map.get(reversed ? pairKey(to, from) : pairKey(from, to)) ?? null
}
