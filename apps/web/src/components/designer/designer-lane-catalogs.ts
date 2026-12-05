/**
 * Static lane catalogs for the designer surface: the English lanes its manifest
 * (`./designer-lanes`, `COMPONENT_DESIGNER_LANES`) names, imported here so they are in this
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
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_p1_designer_panels } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
import { en as en_t5_platform_edges } from '@learning-hub/core/i18n/catalogs/lanes/t5-platform-edges'
import { en as en_a15_route_focus } from '@learning-hub/core/i18n/catalogs/lanes/a15-route-focus'
import { en as en_p1_designer_panels } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

registerLaneCatalogs({
  'l3-designer-settings': en_l3_designer_settings,
  'p1-designer-panels': en_p1_designer_panels,
  't5-platform-edges': en_t5_platform_edges,
  'a15-route-focus': en_a15_route_focus,
  'p1-designer-panels': en_p1_designer_panels,
  'failure-what': en_failure_what,
})

// 'a15-route-focus' holds shell.skipNav, the skip link FocusManager paints. The manifest cannot
// see it: the key's camelCase segment fails the lowercase-only key pattern the static scans derive
// manifests with, so no manifest names the lane. It is registered here because this surface is the
// one that paints the word, and a raw key in the served HTML is the defect this module exists to
// remove.
