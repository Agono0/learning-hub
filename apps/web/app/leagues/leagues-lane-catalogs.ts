/**
 * Static lane catalogs for the leagues surface: the English lanes its manifest
 * (`./leagues-lanes`, `APP_LEAGUES_LANES`) names, imported here so they are in this surface's own
 * module graph instead of arriving after paint.
 *
 * Every file under this surface that renders catalog words imports this module, so the lanes are
 * merged into `CATALOGS.en` (`registerLaneCatalogs`, packages/core/src/i18n/catalogs/registry.ts)
 * before the surface renders. The imports below mirror the manifest's list one for one.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_l9_leagues_actions } from '@learning-hub/core/i18n/catalogs/lanes/l9-leagues-actions'
import { en as en_l9_leagues_page } from '@learning-hub/core/i18n/catalogs/lanes/l9-leagues-page'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  'l9-leagues-actions': en_l9_leagues_actions,
  'l9-leagues-page': en_l9_leagues_page,
})
