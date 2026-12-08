/**
 * Static lane catalogs for the search surface: the English lanes its manifest
 * (`./search-lanes`, `APP_SEARCH_LANES`) names, imported here so they are in this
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
import { en as en_l2_pages_graph } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph'
import { en as en_l4c_search_links } from '@learning-hub/core/i18n/catalogs/lanes/l4c-search-links'
import { en as en_remedial_panel } from '@learning-hub/core/i18n/catalogs/lanes/remedial-panel'
import { en as en_s6b_search_library } from '@learning-hub/core/i18n/catalogs/lanes/s6b-search-library'
import { en as en_s6b_search_page } from '@learning-hub/core/i18n/catalogs/lanes/s6b-search-page'

registerLaneCatalogs({
  'l2-pages-graph': en_l2_pages_graph,
  'l4c-search-links': en_l4c_search_links,
  'remedial-panel': en_remedial_panel,
  's6b-search-library': en_s6b_search_library,
  's6b-search-page': en_s6b_search_page,
})
