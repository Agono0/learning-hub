/**
 * Static lane catalogs for the games surface: the English lanes its manifest
 * (`./games-lanes`, `APP_GAMES_LANES`) names, imported here so they are in this surface's own
 * module graph instead of arriving after paint.
 *
 * Every file under this surface that renders catalog words imports this module, so the lanes are
 * merged into `CATALOGS.en` (`registerLaneCatalogs`, packages/core/src/i18n/catalogs/registry.ts)
 * before the surface renders, on the server and on the client: the served HTML and the first paint
 * carry words, not keys. The imports below mirror the manifest's list one for one; a manifest edit
 * that is not matched here leaves that lane's keys showing as keys on this surface.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_games } from '@learning-hub/core/i18n/catalogs/lanes/games'
import { en as en_l9_duels_local } from '@learning-hub/core/i18n/catalogs/lanes/l9-duels-local'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  'games': en_games,
  'l9-duels-local': en_l9_duels_local,
})
