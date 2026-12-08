/**
 * Static lane catalogs for the planner surface: the English lanes its manifest
 * (`./planner-lanes`, `COMPONENT_PLANNER_LANES`) names, imported here so they are in this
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
// ExamPaceLines paints the course link with `a14.authoring.panel.course` (#8018), so this surface
// declares that lane and carries it like the rest.
import { en as en_a14_hand_marks } from '@learning-hub/core/i18n/catalogs/lanes/a14-hand-marks'
import { en as en_pln_export } from '@learning-hub/core/i18n/catalogs/lanes/pln-export'
import { en as en_pln_page } from '@learning-hub/core/i18n/catalogs/lanes/pln-page'
import { en as en_pln_import } from '@learning-hub/core/i18n/catalogs/lanes/pln-import'
import { en as en_pln_workload } from '@learning-hub/core/i18n/catalogs/lanes/pln-workload'
import { en as en_l11b_planner_day } from '@learning-hub/core/i18n/catalogs/lanes/l11b-planner-day'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_foc_week } from '@learning-hub/core/i18n/catalogs/lanes/foc-week'
import { en as en_foc_writeback } from '@learning-hub/core/i18n/catalogs/lanes/foc-writeback'
import { en as en_foc_block_start } from '@learning-hub/core/i18n/catalogs/lanes/foc-block-start'
import { en as en_axs_planner_keyboard } from '@learning-hub/core/i18n/catalogs/lanes/axs-planner-keyboard'
// NightGuardSheet reports a failed save through reportWriteFailure(err, 'failure.what.plannedBlock'),
// which resolves the key at runtime: without this import that failure reads as the key itself.
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

registerLaneCatalogs({
  'a14-hand-marks': en_a14_hand_marks,
  'failure-what': en_failure_what,
  'axs-planner-keyboard': en_axs_planner_keyboard,
  'foc-block-start': en_foc_block_start,
  'pln-export': en_pln_export,
  'pln-page': en_pln_page,
  'pln-import': en_pln_import,
  'pln-workload': en_pln_workload,
  'l11b-planner-day': en_l11b_planner_day,
  'l6-learning-capture': en_l6_learning_capture,
  'foc-week': en_foc_week,
  'foc-writeback': en_foc_writeback,
})
