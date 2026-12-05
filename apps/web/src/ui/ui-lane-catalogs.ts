/**
 * Static lane catalogs for the ui surface: the English lanes its manifest
 * (`./ui-lanes`, `UI_SURFACE_LANES`) names, imported here so they are in this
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
import { en as en_l18_ocr_text_layer } from '@learning-hub/core/i18n/catalogs/lanes/l18-ocr-text-layer'
import { en as en_s5_rv5a_textsearch } from '@learning-hub/core/i18n/catalogs/lanes/s5-rv5a-textsearch'
import { en as en_a18_install_affordance } from '@learning-hub/core/i18n/catalogs/lanes/a18-install-affordance'
import { en as en_a18b_sw_update } from '@learning-hub/core/i18n/catalogs/lanes/a18b-sw-update'
import { en as en_l10c_studios } from '@learning-hub/core/i18n/catalogs/lanes/l10c-studios'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_s5ink_layers } from '@learning-hub/core/i18n/catalogs/lanes/s5ink-layers'
import { en as en_a15_settings_a11y } from '@learning-hub/core/i18n/catalogs/lanes/a15-settings-a11y'
import { en as en_s4_ar_studios } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { en as en_s54_hud_keys } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys'
import { en as en_s57_hud_keys } from '@learning-hub/core/i18n/catalogs/lanes/s57-hud-keys'
import { en as en_s58_hud_states } from '@learning-hub/core/i18n/catalogs/lanes/s58-hud-states'
import { en as en_ui_kit_telemetry } from '@learning-hub/core/i18n/catalogs/lanes/ui-kit-telemetry'

registerLaneCatalogs({
  'a18-install-affordance': en_a18_install_affordance,
  'a18b-sw-update': en_a18b_sw_update,
  'l10c-studios': en_l10c_studios,
  'l3-designer-settings': en_l3_designer_settings,
  'l6-learning-capture': en_l6_learning_capture,
  's5ink-layers': en_s5ink_layers,
  'a15-settings-a11y': en_a15_settings_a11y,
  'l18-ocr-text-layer': en_l18_ocr_text_layer,
  's5-rv5a-textsearch': en_s5_rv5a_textsearch,
  's4-ar-studios': en_s4_ar_studios,
  's54-hud-keys': en_s54_hud_keys,
  's57-hud-keys': en_s57_hud_keys,
  's58-hud-states': en_s58_hud_states,
  'ui-kit-telemetry': en_ui_kit_telemetry,
})

// 'a15-settings-a11y' holds ui.toggle.on/off, the state words every Toggle paints. The manifest
// cannot see them: the key is built from a variable (`t(toggleStateKey(checked))` in Toggle.tsx,
// the literal lives in src/lib/control-a11y.ts, which is why the lib manifest names the lane). The
// lane is registered here as well because this surface is the one that paints the words, and a raw
// key in the served HTML is the defect this module exists to remove.
