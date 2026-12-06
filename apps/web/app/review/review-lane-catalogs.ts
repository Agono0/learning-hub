/**
 * Static lane catalogs for the review surface: the English lanes its manifest
 * (`./review-lanes`, `APP_REVIEW_LANES`) names, imported here so they are in this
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

 * `u1-duration-units` is registered here but is not in the manifest: the interval badge is built by
 * `formatIntervalParts` (`@/lib/interval-label`), which picks `unit.duration.*` at runtime from the
 * unit on the interval, so this surface holds no literal key the manifest derivation can see. Without
 * the registration the badge renders the key itself on the English first paint (#3222).
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_l7_review_flow } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'
import { en as en_m1_state_messages } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages'
import { en as en_tch_teaching } from '@learning-hub/core/i18n/catalogs/lanes/tch-teaching'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_u1_duration_units } from '@learning-hub/core/i18n/catalogs/lanes/u1-duration-units'

registerLaneCatalogs({
  'l6-learning-capture': en_l6_learning_capture,
  'l7-review-flow': en_l7_review_flow,
  'm1-state-messages': en_m1_state_messages,
  'tch-teaching': en_tch_teaching,
  'failure-what': en_failure_what,
  'u1-duration-units': en_u1_duration_units,
})
