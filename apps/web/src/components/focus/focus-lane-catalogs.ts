/**
 * Static lane catalogs for the focus surface: the English lanes its manifest
 * (`./focus-lanes`, `COMPONENT_FOCUS_LANES`) names, imported here so they are in this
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
import { en as en_c4_focus_scene } from '@learning-hub/core/i18n/catalogs/lanes/c4-focus-scene'
import { en as en_c4b_focus_long } from '@learning-hub/core/i18n/catalogs/lanes/c4b-focus-long'
import { en as en_c4c_focus_movement } from '@learning-hub/core/i18n/catalogs/lanes/c4c-focus-movement'
import { en as en_foc_notes } from '@learning-hub/core/i18n/catalogs/lanes/foc-notes'
import { en as en_l10c_studios } from '@learning-hub/core/i18n/catalogs/lanes/l10c-studios'
import { en as en_t5_platform_edges } from '@learning-hub/core/i18n/catalogs/lanes/t5-platform-edges'
import { en as en_a6f_focus_goal } from '@learning-hub/core/i18n/catalogs/lanes/a6f-focus-goal'
import { en as en_foc_week } from '@learning-hub/core/i18n/catalogs/lanes/foc-week'
import { en as en_foc_strip } from '@learning-hub/core/i18n/catalogs/lanes/foc-strip'
import { en as en_foc_start } from '@learning-hub/core/i18n/catalogs/lanes/foc-start'
import { en as en_foc_end } from '@learning-hub/core/i18n/catalogs/lanes/foc-end'
import { en as en_foc_block_start } from '@learning-hub/core/i18n/catalogs/lanes/foc-block-start'
import { en as en_foc_phone } from '@learning-hub/core/i18n/catalogs/lanes/foc-phone'
import { en as en_foc_room } from '@learning-hub/core/i18n/catalogs/lanes/foc-room'
import { en as en_c4c_focus_wiring } from '@learning-hub/core/i18n/catalogs/lanes/c4c-focus-wiring'
import { en as en_a15_settings_a11y } from '@learning-hub/core/i18n/catalogs/lanes/a15-settings-a11y'
import { en as en_a15_route_focus } from '@learning-hub/core/i18n/catalogs/lanes/a15-route-focus'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

registerLaneCatalogs({
  'a15-route-focus': en_a15_route_focus,
  'a15-settings-a11y': en_a15_settings_a11y,
  'a6-ambient-blocklist': en_a6_ambient_blocklist,
  'a6f-focus-goal': en_a6f_focus_goal,
  'c4-focus-scene': en_c4_focus_scene,
  'c4b-focus-long': en_c4b_focus_long,
  'c4c-focus-movement': en_c4c_focus_movement,
  'c4c-focus-wiring': en_c4c_focus_wiring,
  'failure-what': en_failure_what,
  'foc-block-start': en_foc_block_start,
  'foc-end': en_foc_end,
  'foc-notes': en_foc_notes,
  'foc-phone': en_foc_phone,
  'foc-room': en_foc_room,
  'foc-start': en_foc_start,
  'foc-strip': en_foc_strip,
  'foc-week': en_foc_week,
  'l10c-studios': en_l10c_studios,
  's4-english-leftovers': en_s4_english_leftovers,
  't5-platform-edges': en_t5_platform_edges,
})
