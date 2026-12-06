/**
 * Static lane catalogs for the courses surface: the English lanes its manifest
 * (`./courses-lanes`, `APP_COURSES_LANES`) names, imported here so they are in this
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
import { en as en_courses_index } from '@learning-hub/core/i18n/catalogs/lanes/courses-index'
import { en as en_courses_learner } from '@learning-hub/core/i18n/catalogs/lanes/courses-learner'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_l9_courses_social } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import { en as en_lms_discussion } from '@learning-hub/core/i18n/catalogs/lanes/lms-discussion'
import { en as en_lms_feedback } from '@learning-hub/core/i18n/catalogs/lanes/lms-feedback'
import { en as en_s6an_placement } from '@learning-hub/core/i18n/catalogs/lanes/s6an-placement'
import { en as en_s6j_product_areas } from '@learning-hub/core/i18n/catalogs/lanes/s6j-product-areas'

registerLaneCatalogs({
  'courses-index': en_courses_index,
  'courses-learner': en_courses_learner,
  'failure-what': en_failure_what,
  'l9-courses-social': en_l9_courses_social,
  'lms-discussion': en_lms_discussion,
  'lms-feedback': en_lms_feedback,
  's6an-placement': en_s6an_placement,
  's6j-product-areas': en_s6j_product_areas,
})
