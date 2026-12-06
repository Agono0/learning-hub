/**
 * Static lane catalogs for the curriculum surface: the English lanes its manifest
 * (`./curriculum-lanes`, `APP_CURRICULUM_LANES`) names, imported here so they are in this surface's
 * own module graph and the first paint carries words, not keys. The imports below mirror the
 * manifest's list one for one. The page reads them through `./use-curriculum-t`.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_curriculum_mock } from '@learning-hub/core/i18n/catalogs/lanes/curriculum-mock'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

registerLaneCatalogs({
  'curriculum-mock': en_curriculum_mock,
  'failure-what': en_failure_what,
})
