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
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_l8_platform_a11y } from '@learning-hub/core/i18n/catalogs/lanes/l8-platform-a11y'
import { en as en_tasks_panels } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels'
import { en as en_tasks_plan_tomorrow } from '@learning-hub/core/i18n/catalogs/lanes/tasks-plan-tomorrow'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  'tasks-panels': en_tasks_panels,
  'tasks-plan-tomorrow': en_tasks_plan_tomorrow,
  'l8-platform-a11y': en_l8_platform_a11y,
})
