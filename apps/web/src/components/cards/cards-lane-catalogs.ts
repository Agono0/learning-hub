/**
 * Static lane catalogs for the cards surface: the English lanes its manifest
 * (`./cards-lanes`, `COMPONENT_CARDS_LANES`) names, imported here so they are in this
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
import { en as en_l11b_card_draft } from '@learning-hub/core/i18n/catalogs/lanes/l11b-card-draft'
import { en as en_l11b_card_note } from '@learning-hub/core/i18n/catalogs/lanes/l11b-card-note'
import { en as en_l11b_card_replace } from '@learning-hub/core/i18n/catalogs/lanes/l11b-card-replace'
import { en as en_l11b_card_versions } from '@learning-hub/core/i18n/catalogs/lanes/l11b-card-versions'
import { en as en_l34_card_browser_bulk } from '@learning-hub/core/i18n/catalogs/lanes/l34-card-browser-bulk'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_l6c_card_schedule } from '@learning-hub/core/i18n/catalogs/lanes/l6c-card-schedule'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  'l11b-card-draft': en_l11b_card_draft,
  'l11b-card-note': en_l11b_card_note,
  'l11b-card-replace': en_l11b_card_replace,
  'l11b-card-versions': en_l11b_card_versions,
  'l34-card-browser-bulk': en_l34_card_browser_bulk,
  'l6-learning-capture': en_l6_learning_capture,
  'l6c-card-schedule': en_l6c_card_schedule,
})
