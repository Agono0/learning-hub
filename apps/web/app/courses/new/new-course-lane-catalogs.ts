/**
 * Static lane catalogs for the New course surface: the English lanes its manifest
 * (`./new-course-lanes`, `APP_COURSES_NEW_LANES`) names, imported so they are in this surface's own
 * module graph and the first paint carries words, not keys. Mirrors the manifest one for one.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_l51_course_new } from '@learning-hub/core/i18n/catalogs/lanes/l51-course-new'

registerLaneCatalogs({
  'l51-course-new': en_l51_course_new,
  'failure-what': en_failure_what,
})
