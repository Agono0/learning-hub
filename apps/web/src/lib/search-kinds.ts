/**
 * Search result kinds and their display labels — the single source of truth
 * for every face of /api/search (command palette, /search page, tests).
 *
 * The union and the label map are held once, in `@learning-hub/core/platform-search-kinds`
 * (spec 25, PLAT-967): this file re-exports them so every caller keeps its import path, and
 * the rule cannot drift between the app and core. apps/web never imports the db package at
 * runtime (it pulls better-sqlite3), which is why core restates the db union.
 */
import {
  SEARCH_KIND_LABELS as CORE_SEARCH_KIND_LABELS,
  type SearchHitKind,
} from '@learning-hub/core/platform-search-kinds/index'

export type { SearchHitKind }

/** Kind → label shown next to each hit (palette chips, /search kind chips). Keyed by string so a hit of an unknown kind reads as undefined, not a type error. */
export const SEARCH_KIND_LABELS: Record<string, string> = CORE_SEARCH_KIND_LABELS

/** A translate function in the shape `createTranslator(locale).t` returns. */
type Translate = (key: string, params?: Record<string, string | number>) => string

/**
 * The kind chip's words: `search.kind.<kind>` from the catalog when there is a translator and the
 * key is there, the English label above otherwise.
 *
 * One helper for all three painters (the palette chips, the /search chips, the scope selector's
 * fallback), so the same hit cannot read two ways depending on where it was found. A key the
 * catalog does not hold comes back as the key itself, which is why the miss is compared and not
 * trusted.
 */
export function searchKindLabel(kind: string, t?: Translate): string {
  const english = SEARCH_KIND_LABELS[kind] ?? kind
  if (!t) return english
  const key = `search.kind.${kind}`
  const value = t(key)
  return value === key || value === '' ? english : value
}
