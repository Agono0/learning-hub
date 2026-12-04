/**
 * Static lane catalogs for the public surface: the English lanes its manifest
 * (`./public-lanes`, `COMPONENT_PUBLIC_LANES`) names, imported here so they are in this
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
import { en as en_c3_page_canvas } from '@learning-hub/core/i18n/catalogs/lanes/c3-page-canvas'
import { en as en_l11b_publish } from '@learning-hub/core/i18n/catalogs/lanes/l11b-publish'
import { en as en_l4c_page_find } from '@learning-hub/core/i18n/catalogs/lanes/l4c-page-find'
import { en as en_pro_guest_reader } from '@learning-hub/core/i18n/catalogs/lanes/pro-guest-reader'

registerLaneCatalogs({
  'c3-page-canvas': en_c3_page_canvas,
  'l11b-publish': en_l11b_publish,
  'l4c-page-find': en_l4c_page_find,
  'pro-guest-reader': en_pro_guest_reader,
})
