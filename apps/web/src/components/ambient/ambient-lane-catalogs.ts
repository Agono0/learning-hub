/**
 * Static lane catalogs for the ambient surface: the English lanes its manifest
 * (`./ambient-lanes`, `COMPONENT_AMBIENT_LANES`) names, imported here so they are in this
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
import { en as en_a6_ambient_blocklist } from '@learning-hub/core/i18n/catalogs/lanes/a6-ambient-blocklist'
import { en as en_a6_scene_tasks } from '@learning-hub/core/i18n/catalogs/lanes/a6-scene-tasks'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_l11c_ambient_presets } from '@learning-hub/core/i18n/catalogs/lanes/l11c-ambient-presets'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l6v_ambient_prefs } from '@learning-hub/core/i18n/catalogs/lanes/l6v-ambient-prefs'
import { en as en_l8d_platform } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { en as en_t7_ambient_resurface } from '@learning-hub/core/i18n/catalogs/lanes/t7-ambient-resurface'
import { en as en_l6_mix_layering_S6_N } from '@learning-hub/core/i18n/catalogs/lanes/l6-mix-layering-S6-N'

registerLaneCatalogs({
  'a6-ambient-blocklist': en_a6_ambient_blocklist,
  'a6-scene-tasks': en_a6_scene_tasks,
  'failure-what': en_failure_what,
  'l11c-ambient-presets': en_l11c_ambient_presets,
  'l3-designer-settings': en_l3_designer_settings,
  'l6-mix-layering-S6-N': en_l6_mix_layering_S6_N,
  'l6v-ambient-prefs': en_l6v_ambient_prefs,
  'l8d-platform': en_l8d_platform,
  't7-ambient-resurface': en_t7_ambient_resurface,
})
