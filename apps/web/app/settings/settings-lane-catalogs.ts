/**
 * Static lane catalogs for the settings surface: the English lanes its manifest
 * (`./settings-lanes`, `APP_SETTINGS_LANES`) names, imported here so they are in this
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
import { en as en_a16_shared_device } from '@learning-hub/core/i18n/catalogs/lanes/a16-shared-device'
import { en as en_l11b_calendar_feed } from '@learning-hub/core/i18n/catalogs/lanes/l11b-calendar-feed'
import { en as en_l12_asset_credits } from '@learning-hub/core/i18n/catalogs/lanes/l12-asset-credits'
import { en as en_l12_device_discovery } from '@learning-hub/core/i18n/catalogs/lanes/l12-device-discovery'
import { en as en_l15_security_settings } from '@learning-hub/core/i18n/catalogs/lanes/l15-security-settings'
import { en as en_l15b_admin_console } from '@learning-hub/core/i18n/catalogs/lanes/l15b-admin-console'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l4_sync_collab } from '@learning-hub/core/i18n/catalogs/lanes/l4-sync-collab'
import { en as en_l22_account_deletion } from '@learning-hub/core/i18n/catalogs/lanes/l22-account-deletion'
import { en as en_l5_security_vault } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'
import { en as en_l8_platform_a11y } from '@learning-hub/core/i18n/catalogs/lanes/l8-platform-a11y'
import { en as en_l8d_platform } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { en as en_vlt_epoch } from '@learning-hub/core/i18n/catalogs/lanes/vlt-epoch'
import { en as en_a16_discover } from '@learning-hub/core/i18n/catalogs/lanes/a16-discover'
import { en as en_cognitive_prefs_S6_U } from '@learning-hub/core/i18n/catalogs/lanes/cognitive-prefs-S6-U'
import { en as en_onboarding_tips_S6_G } from '@learning-hub/core/i18n/catalogs/lanes/onboarding-tips-S6-G'
import { en as en_s39_settings_states } from '@learning-hub/core/i18n/catalogs/lanes/s39-settings-states'
import { en as en_s56_tokens_removal } from '@learning-hub/core/i18n/catalogs/lanes/s56-tokens-removal'
import { en as en_s6a_settings } from '@learning-hub/core/i18n/catalogs/lanes/s6a-settings'
import { en as en_wiring_S6_AE } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE'
import { en as en_a16_capture_quick } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-quick'
import { en as en_a16b_cognitive_forms } from '@learning-hub/core/i18n/catalogs/lanes/a16b-cognitive-forms'
import { en as en_a16_capture_scan } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-scan'
import { en as en_c4_focus_scene } from '@learning-hub/core/i18n/catalogs/lanes/c4-focus-scene'
import { en as en_s6am_surgery_prefs } from '@learning-hub/core/i18n/catalogs/lanes/s6am-surgery-prefs'
import { en as en_a15_settings_a11y } from '@learning-hub/core/i18n/catalogs/lanes/a15-settings-a11y'
import { en as en_a16_destructive } from '@learning-hub/core/i18n/catalogs/lanes/a16-destructive'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

registerLaneCatalogs({
  'a15-settings-a11y': en_a15_settings_a11y,
  'a16-capture-quick': en_a16_capture_quick,
  'a16-capture-scan': en_a16_capture_scan,
  'a16-discover': en_a16_discover,
  'a16-shared-device': en_a16_shared_device,
  'a16b-cognitive-forms': en_a16b_cognitive_forms,
  'c4-focus-scene': en_c4_focus_scene,
  'cognitive-prefs-S6-U': en_cognitive_prefs_S6_U,
  'failure-what': en_failure_what,
  'l11b-calendar-feed': en_l11b_calendar_feed,
  'l12-asset-credits': en_l12_asset_credits,
  'l12-device-discovery': en_l12_device_discovery,
  'l15-security-settings': en_l15_security_settings,
  'l15b-admin-console': en_l15b_admin_console,
  'l3-designer-settings': en_l3_designer_settings,
  'l4-sync-collab': en_l4_sync_collab,
  'l22-account-deletion': en_l22_account_deletion,
  'l5-security-vault': en_l5_security_vault,
  'l8-platform-a11y': en_l8_platform_a11y,
  'l8d-platform': en_l8d_platform,
  'onboarding-tips-S6-G': en_onboarding_tips_S6_G,
  's39-settings-states': en_s39_settings_states,
  's56-tokens-removal': en_s56_tokens_removal,
  's6a-settings': en_s6a_settings,
  's6am-surgery-prefs': en_s6am_surgery_prefs,
  'a16-destructive': en_a16_destructive,
  'vlt-epoch': en_vlt_epoch,
  'wiring-S6-AE': en_wiring_S6_AE,
})
