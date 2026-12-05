/**
 * Static lane catalogs for `/tasks/finish-day`: the lane its manifest names, imported here so it is
 * in this route's own module graph instead of arriving after paint.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_finish_day_page } from '@learning-hub/core/i18n/catalogs/lanes/finish-day-page'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  'finish-day-page': en_finish_day_page,
})
