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
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_s3_worklog } from '@learning-hub/core/i18n/catalogs/lanes/s3-worklog'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  's3-worklog': en_s3_worklog,
})
