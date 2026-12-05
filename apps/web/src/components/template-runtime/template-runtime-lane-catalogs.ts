/**
 * Static lane catalogs for the template-runtime surface: the English lanes its manifest
 * (`./template-runtime-lanes`, `COMPONENT_TEMPLATE_RUNTIME_LANES`) names, imported here so they are in this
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
import { en as en_l11_template_builder } from '@learning-hub/core/i18n/catalogs/lanes/l11-template-builder'
import { en as en_l11c_template_links } from '@learning-hub/core/i18n/catalogs/lanes/l11c-template-links'
import { en as en_l11d_template_publish } from '@learning-hub/core/i18n/catalogs/lanes/l11d-template-publish'

registerLaneCatalogs({
  'l11-template-builder': en_l11_template_builder,
  'l11d-template-publish': en_l11d_template_publish,
  'l11c-template-links': en_l11c_template_links,
})
