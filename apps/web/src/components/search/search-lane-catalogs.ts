/**
 * Static lane catalogs for the search surface: the English lanes its manifest
 * (`./search-lanes`, `COMPONENT_SEARCH_LANES`) names, imported here so they are in this
 * surface's own module graph instead of arriving after paint.
 *
 * Every file under this surface that renders catalog words imports this module, so the
 * lanes are merged into `CATALOGS.en` (`registerLaneCatalogs`,
 * packages/core/src/i18n/catalogs/registry.ts) before the surface renders, on the server
 * and on the client: the served HTML and the first paint carry words, not keys. The
 * per-route cost stays this surface's own lanes - no shared module imports every lane -
 * and `registerLaneCatalogs` marks each lane loaded, so a later `ensureLanes` for the
 * same lane resolves without fetching a chunk this graph already carries. Arabic keeps
 * its own path: the `ar` chunk lands after mount (`LocaleBootstrap`) and the surface
 * re-resolves against it, exactly as it does for a lane that arrives late.
 *
 * The imports below mirror the manifest's list one for one; a manifest edit that is not
 * matched here leaves that lane's keys showing as keys on this surface, which is exactly the
 * defect this module exists to remove.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l4c_page_find } from '@learning-hub/core/i18n/catalogs/lanes/l4c-page-find'
import { en as en_l4c_saved_search } from '@learning-hub/core/i18n/catalogs/lanes/l4c-saved-search'
import { en as en_l4c_search_ask } from '@learning-hub/core/i18n/catalogs/lanes/l4c-search-ask'
import { en as en_l4c_search_export } from '@learning-hub/core/i18n/catalogs/lanes/l4c-search-export'
import { en as en_l4c_search_links } from '@learning-hub/core/i18n/catalogs/lanes/l4c-search-links'
import { en as en_l4c_search_results } from '@learning-hub/core/i18n/catalogs/lanes/l4c-search-results'
import { en as en_l4c_search_share } from '@learning-hub/core/i18n/catalogs/lanes/l4c-search-share'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_s6b_search_library } from '@learning-hub/core/i18n/catalogs/lanes/s6b-search-library'

registerLaneCatalogs({
  'l4c-page-find': en_l4c_page_find,
  'l4c-saved-search': en_l4c_saved_search,
  'l4c-search-ask': en_l4c_search_ask,
  'l4c-search-export': en_l4c_search_export,
  'l4c-search-links': en_l4c_search_links,
  'l4c-search-results': en_l4c_search_results,
  'l4c-search-share': en_l4c_search_share,
  'l6-learning-capture': en_l6_learning_capture,
  's6b-search-library': en_s6b_search_library,
})
