/**
 * Static lane catalogs for the share surface: the English lanes its manifest
 * (`./share-lanes`, `COMPONENT_SHARE_LANES`) names, imported here so they are in this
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
import { en as en_l10c_studios } from '@learning-hub/core/i18n/catalogs/lanes/l10c-studios'
import { en as en_l11b_card_reports } from '@learning-hub/core/i18n/catalogs/lanes/l11b-card-reports'
import { en as en_l11b_channel_close } from '@learning-hub/core/i18n/catalogs/lanes/l11b-channel-close'
import { en as en_l11b_share_reach } from '@learning-hub/core/i18n/catalogs/lanes/l11b-share-reach'
import { en as en_bulk_share_S6_U } from '@learning-hub/core/i18n/catalogs/lanes/bulk-share-S6-U'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_m1_state_messages } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages'
import { en as en_s6ad_library_copy } from '@learning-hub/core/i18n/catalogs/lanes/s6ad-library-copy'
import { en as en_s6j_product_areas } from '@learning-hub/core/i18n/catalogs/lanes/s6j-product-areas'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_l12_share_advanced } from '@learning-hub/core/i18n/catalogs/lanes/l12-share-advanced'

registerLaneCatalogs({
  'a16-destructive': en_a16_destructive,
  's6j-product-areas': en_s6j_product_areas,
  'bulk-share-S6-U': en_bulk_share_S6_U,
  'failure-what': en_failure_what,
  'l10c-studios': en_l10c_studios,
  'l11b-card-reports': en_l11b_card_reports,
  'l11b-channel-close': en_l11b_channel_close,
  'l11b-share-reach': en_l11b_share_reach,
  'l12-share-advanced': en_l12_share_advanced,
  'l6-learning-capture': en_l6_learning_capture,
  'm1-state-messages': en_m1_state_messages,
  's6ad-library-copy': en_s6ad_library_copy,
})
