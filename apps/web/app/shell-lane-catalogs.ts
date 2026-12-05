/**
 * Static lane catalogs for the shell surface: the English lanes its manifest
 * (`./shell-lanes`, `APP_SHELL_LANES`) names, imported here so they are in this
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
import { en as en_wiring_S6_AE } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE'
import { en as en_c4_focus_scene } from '@learning-hub/core/i18n/catalogs/lanes/c4-focus-scene'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_foc_block_start } from '@learning-hub/core/i18n/catalogs/lanes/foc-block-start'
import { en as en_foc_phone } from '@learning-hub/core/i18n/catalogs/lanes/foc-phone'
import { en as en_foc_room } from '@learning-hub/core/i18n/catalogs/lanes/foc-room'
import { en as en_foc_week } from '@learning-hub/core/i18n/catalogs/lanes/foc-week'
import { en as en_interference_page } from '@learning-hub/core/i18n/catalogs/lanes/interference-page'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l3_page_designer_layout } from '@learning-hub/core/i18n/catalogs/lanes/l3-page-designer-layout'
import { en as en_a11_weakness_radar } from '@learning-hub/core/i18n/catalogs/lanes/a11-weakness-radar'
import { en as en_c1_capture_intake } from '@learning-hub/core/i18n/catalogs/lanes/c1-capture-intake'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_s4_ar_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-leftovers'
import { en as en_s4_ar_studios } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { en as en_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { en as en_s4_page_titles } from '@learning-hub/core/i18n/catalogs/lanes/s4-page-titles'
import { en as en_s4_s50 } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'
import { en as en_a6f_focus_goal } from '@learning-hub/core/i18n/catalogs/lanes/a6f-focus-goal'
import { en as en_bulk_share_S6_U } from '@learning-hub/core/i18n/catalogs/lanes/bulk-share-S6-U'
import { en as en_s6j_product_areas } from '@learning-hub/core/i18n/catalogs/lanes/s6j-product-areas'
import { en as en_t2_plan_sharing } from '@learning-hub/core/i18n/catalogs/lanes/t2-plan-sharing'
import { en as en_tutor_page } from '@learning-hub/core/i18n/catalogs/lanes/tutor-page'

registerLaneCatalogs({
  'wiring-S6-AE': en_wiring_S6_AE,
  'c4-focus-scene': en_c4_focus_scene,
  'failure-what': en_failure_what,
  'foc-block-start': en_foc_block_start,
  'foc-phone': en_foc_phone,
  'foc-room': en_foc_room,
  'foc-week': en_foc_week,
  'interference-page': en_interference_page,
  'l3-designer-settings': en_l3_designer_settings,
  'l3-page-designer-layout': en_l3_page_designer_layout,
  'a11-weakness-radar': en_a11_weakness_radar,
  'c1-capture-intake': en_c1_capture_intake,
  'l6-learning-capture': en_l6_learning_capture,
  's4-ar-leftovers': en_s4_ar_leftovers,
  's4-ar-studios': en_s4_ar_studios,
  's4-english-leftovers': en_s4_english_leftovers,
  's4-page-titles': en_s4_page_titles,
  's4-s50': en_s4_s50,
  'a6f-focus-goal': en_a6f_focus_goal,
  'bulk-share-S6-U': en_bulk_share_S6_U,
  's6j-product-areas': en_s6j_product_areas,
  't2-plan-sharing': en_t2_plan_sharing,
  'tutor-page': en_tutor_page,
})
