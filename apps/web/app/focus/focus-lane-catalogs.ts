/**
 * Static lane catalogs for the focus surface: the English lanes its manifest
 * (`./focus-lanes`, `APP_FOCUS_LANES`) names, imported here so they are in this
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
import { en as en_a15_route_focus } from '@learning-hub/core/i18n/catalogs/lanes/a15-route-focus'
import { en as en_a18_route_motivation } from '@learning-hub/core/i18n/catalogs/lanes/a18-route-motivation'
import { en as en_a6f_focus_goal } from '@learning-hub/core/i18n/catalogs/lanes/a6f-focus-goal'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_foc_block_start } from '@learning-hub/core/i18n/catalogs/lanes/foc-block-start'
import { en as en_foc_phone } from '@learning-hub/core/i18n/catalogs/lanes/foc-phone'
import { en as en_foc_week } from '@learning-hub/core/i18n/catalogs/lanes/foc-week'

registerLaneCatalogs({
  'a15-route-focus': en_a15_route_focus,
  'a18-route-motivation': en_a18_route_motivation,
  'a6f-focus-goal': en_a6f_focus_goal,
  'failure-what': en_failure_what,
  'foc-block-start': en_foc_block_start,
  'foc-phone': en_foc_phone,
  'foc-week': en_foc_week,
})
