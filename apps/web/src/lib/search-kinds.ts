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
