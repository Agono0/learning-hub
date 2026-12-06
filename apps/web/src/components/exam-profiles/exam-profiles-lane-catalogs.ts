/**
 * Static lane catalogs for the exam-profiles surface: the English lanes its manifest
 * (`./exam-profiles-lanes`, `COMPONENT_EXAM_PROFILES_LANES`) names, imported here so they are in this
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
import { en as en_a16_exam_a11y } from '@learning-hub/core/i18n/catalogs/lanes/a16-exam-a11y'
import { en as en_are_analytics } from '@learning-hub/core/i18n/catalogs/lanes/are-analytics'
import { en as en_are_board } from '@learning-hub/core/i18n/catalogs/lanes/are-board'
import { en as en_are_content } from '@learning-hub/core/i18n/catalogs/lanes/are-content'
import { en as en_are_disputes } from '@learning-hub/core/i18n/catalogs/lanes/are-disputes'
import { en as en_are_sitting } from '@learning-hub/core/i18n/catalogs/lanes/are-sitting'
import { en as en_l8_platform_a11y } from '@learning-hub/core/i18n/catalogs/lanes/l8-platform-a11y'
import { en as en_l24_exam_profiles_S6_I } from '@learning-hub/core/i18n/catalogs/lanes/l24-exam-profiles-S6-I'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  'a16-exam-a11y': en_a16_exam_a11y,
  'are-analytics': en_are_analytics,
  'are-board': en_are_board,
  'are-content': en_are_content,
  'are-disputes': en_are_disputes,
  'are-sitting': en_are_sitting,
  'failure-what': en_failure_what,
  'l24-exam-profiles-S6-I': en_l24_exam_profiles_S6_I,
  'l8-platform-a11y': en_l8_platform_a11y,
})
