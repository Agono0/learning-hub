/**
 * Static lane catalogs for the `/planner` route: the English lanes its manifest
 * (`./planner-lanes`, `APP_PLANNER_LANES`) names, imported here so they are in this route's own
 * module graph instead of arriving after paint.
 *
 * Every file under this directory that renders catalog words imports this module, so the lanes are
 * merged into `CATALOGS.en` (`registerLaneCatalogs`,
 * packages/core/src/i18n/catalogs/registry.ts) before the route renders, on the server and on the
 * client: the served HTML and the first paint carry words, not keys. Arabic keeps its own path: the
 * `ar` chunk lands after mount (`LocaleBootstrap`) and the route re-resolves against it, exactly as
 * it does for a lane that arrives late.
 *
 * The imports below mirror the manifest's list one for one; a manifest edit that is not matched here
 * leaves that lane's keys showing as keys on this surface, which is exactly the defect this module
 * exists to remove.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_pln_page } from '@learning-hub/core/i18n/catalogs/lanes/pln-page'

registerLaneCatalogs({
  'pln-page': en_pln_page,
})
