/**
 * Static lane catalogs for `/tasks` and the pages under it: the lanes its manifest names, imported
 * here so they are in this route's own module graph instead of arriving after paint.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_s4_ar_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-leftovers'
import { en as en_s4_ar_studios } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { en as en_s4_s50 } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'
import { en as en_t2_plan_sharing } from '@learning-hub/core/i18n/catalogs/lanes/t2-plan-sharing'
import { en as en_tasks_page } from '@learning-hub/core/i18n/catalogs/lanes/tasks-page'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  's4-ar-leftovers': en_s4_ar_leftovers,
  's4-ar-studios': en_s4_ar_studios,
  's4-s50': en_s4_s50,
  't2-plan-sharing': en_t2_plan_sharing,
  'tasks-page': en_tasks_page,
})
