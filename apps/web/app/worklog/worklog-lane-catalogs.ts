/**
 * Static lane catalogs for the worklog surface: the English lanes its manifest
 * (`./worklog-lanes`, `APP_WORKLOG_LANES`) names, imported here so they are in this
 * surface's own module graph instead of arriving after paint.
 *
 * The page imports this module, so the lanes are merged into `CATALOGS.en`
 * (`registerLaneCatalogs`, packages/core/src/i18n/catalogs/registry.ts) before the surface
 * renders, on the server and on the client: the served HTML and the first paint carry words,
 * not keys. Arabic keeps its own path: the `ar` chunk lands after mount (`LocaleBootstrap`)
 * and the surface re-resolves against it.
 *
 * The imports below mirror the manifest's list one for one; a manifest edit that is not
 * matched here leaves that lane's keys showing as keys on this surface, which is exactly the
 * defect this module exists to remove.
 *
 * The task summary table this route renders (S3-46, `src/components/tasks/TaskSummaryTable.tsx`)
 * paints two lanes of its own: its captions and column headers come from `tasks-panels`
 * ('taskspanels.summary.task' is the first header) and its durations from `u1-duration-units`
 * through `formatDurationMs` ('unit.duration.minutes' and its siblings). Both are imported here
 * too, so this route carries the words it paints rather than the lanes its own `t()` calls name.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_s3_worklog } from '@learning-hub/core/i18n/catalogs/lanes/s3-worklog'
import { en as en_tasks_panels } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels'
import { en as en_u1_duration_units } from '@learning-hub/core/i18n/catalogs/lanes/u1-duration-units'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  's3-worklog': en_s3_worklog,
  'tasks-panels': en_tasks_panels,
  'u1-duration-units': en_u1_duration_units,
})
