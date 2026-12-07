/**
 * Static lane catalogs for the tasks surface: the English lanes its manifest
 * (`./tasks-lanes`, `COMPONENT_TASKS_LANES`) names, imported here so they are in this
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
import { en as en_a16_destructive } from '@learning-hub/core/i18n/catalogs/lanes/a16-destructive'
import { en as en_axs_planner_keyboard } from '@learning-hub/core/i18n/catalogs/lanes/axs-planner-keyboard'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_l8_platform_a11y } from '@learning-hub/core/i18n/catalogs/lanes/l8-platform-a11y'
import { en as en_pln_task_templates } from '@learning-hub/core/i18n/catalogs/lanes/pln-task-templates'
import { en as en_pln_page } from '@learning-hub/core/i18n/catalogs/lanes/pln-page'
import { en as en_t2_plan_sharing } from '@learning-hub/core/i18n/catalogs/lanes/t2-plan-sharing'
import { en as en_tasks_panels } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels'
import { en as en_tasks_plan_tomorrow } from '@learning-hub/core/i18n/catalogs/lanes/tasks-plan-tomorrow'

import { en as en_u1_duration_units } from '@learning-hub/core/i18n/catalogs/lanes/u1-duration-units'

// interval-label owns the unit keys; these callers must also have them before first paint.
registerLaneCatalogs({
  'a16-destructive': en_a16_destructive,
  'u1-duration-units': en_u1_duration_units,
  'axs-planner-keyboard': en_axs_planner_keyboard,
  'failure-what': en_failure_what,
  'l8-platform-a11y': en_l8_platform_a11y,
  'pln-page': en_pln_page,
  'pln-task-templates': en_pln_task_templates,
  't2-plan-sharing': en_t2_plan_sharing,
  'tasks-panels': en_tasks_panels,
  'tasks-plan-tomorrow': en_tasks_plan_tomorrow,
})
