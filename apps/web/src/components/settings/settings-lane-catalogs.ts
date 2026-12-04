/**
 * Static lane catalogs for the settings surface: the English lanes its manifest
 * (`./settings-lanes`, `COMPONENT_SETTINGS_LANES`) names, imported here so they are in this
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
import { en as en_a7_history_settings } from '@learning-hub/core/i18n/catalogs/lanes/a7-history-settings'
import { en as en_l11b_calendar_feed } from '@learning-hub/core/i18n/catalogs/lanes/l11b-calendar-feed'
import { en as en_l12_asset_credits } from '@learning-hub/core/i18n/catalogs/lanes/l12-asset-credits'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l5_owner_auth } from '@learning-hub/core/i18n/catalogs/lanes/l5-owner-auth'
import { en as en_l7_forms_export } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'

registerLaneCatalogs({
  'a7-history-settings': en_a7_history_settings,
  'l11b-calendar-feed': en_l11b_calendar_feed,
  'l12-asset-credits': en_l12_asset_credits,
  'l3-designer-settings': en_l3_designer_settings,
  'l5-owner-auth': en_l5_owner_auth,
  'l7-forms-export': en_l7_forms_export,
})
