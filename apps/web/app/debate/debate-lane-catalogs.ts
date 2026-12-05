/**
 * Static lane catalogs for the debate surface: the English lanes its manifest
 * (`./debate-lanes`, `APP_DEBATE_LANES`) names, imported here so they are in this surface's own
 * module graph and the served HTML carries words, not keys (same shape as
 * `../arena-3d/arena-3d-lane-catalogs.ts`). The imports mirror the manifest's list one for one.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_l47_debate_page } from '@learning-hub/core/i18n/catalogs/lanes/l47-debate-page'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  'l47-debate-page': en_l47_debate_page,
})
