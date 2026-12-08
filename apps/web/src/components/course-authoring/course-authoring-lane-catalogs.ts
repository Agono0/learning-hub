/**
 * Static lane catalogs for the course-authoring surface: the English lanes its manifest
 * (`./course-authoring-lanes`, `COMPONENT_COURSE_AUTHORING_LANES`) names, imported here so they are in this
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
import { en as en_a14_hand_marks } from '@learning-hub/core/i18n/catalogs/lanes/a14-hand-marks'
import { en as en_changelog } from '@learning-hub/core/i18n/catalogs/lanes/changelog-feedback'
import { en as en_s6ad_library_copy } from '@learning-hub/core/i18n/catalogs/lanes/s6ad-library-copy'

registerLaneCatalogs({
  'a14-hand-marks': en_a14_hand_marks,
  'changelog-feedback': en_changelog,
  's6ad-library-copy': en_s6ad_library_copy,
})
