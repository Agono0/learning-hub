/**
 * Static lane catalogs for the lib surface: the English lanes its manifest
 * (`./lib-lanes`, `LIB_HELPER_LANES`) names, imported here so they are in this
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
import { en as en_a15_settings_a11y } from '@learning-hub/core/i18n/catalogs/lanes/a15-settings-a11y'
import { en as en_a16_capture_accessibility } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-accessibility'
import { en as en_a16_capture_quick } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-quick'
import { en as en_a16_shared_device } from '@learning-hub/core/i18n/catalogs/lanes/a16-shared-device'
import { en as en_a16_support_surface } from '@learning-hub/core/i18n/catalogs/lanes/a16-support-surface'
import { en as en_a6f_focus_goal } from '@learning-hub/core/i18n/catalogs/lanes/a6f-focus-goal'
import { en as en_are_analytics } from '@learning-hub/core/i18n/catalogs/lanes/are-analytics'
import { en as en_are_board } from '@learning-hub/core/i18n/catalogs/lanes/are-board'
import { en as en_are_disputes } from '@learning-hub/core/i18n/catalogs/lanes/are-disputes'
import { en as en_bulk_share_S6_U } from '@learning-hub/core/i18n/catalogs/lanes/bulk-share-S6-U'
import { en as en_cap_capture_organize } from '@learning-hub/core/i18n/catalogs/lanes/cap-capture-organize'
import { en as en_foc_week } from '@learning-hub/core/i18n/catalogs/lanes/foc-week'
import { en as en_interference_page } from '@learning-hub/core/i18n/catalogs/lanes/interference-page'
import { en as en_l10c_studios } from '@learning-hub/core/i18n/catalogs/lanes/l10c-studios'
import { en as en_l11b_consistency } from '@learning-hub/core/i18n/catalogs/lanes/l11b-consistency'
import { en as en_l15_security_settings } from '@learning-hub/core/i18n/catalogs/lanes/l15-security-settings'
import { en as en_l15b_admin_console } from '@learning-hub/core/i18n/catalogs/lanes/l15b-admin-console'
import { en as en_l15c_c8_workspace_admin } from '@learning-hub/core/i18n/catalogs/lanes/l15c-c8-workspace-admin'
import { en as en_l2_pages_collab } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-collab'
import { en as en_l2_pages_graph } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph'
import { en as en_l3_design_marketplace } from '@learning-hub/core/i18n/catalogs/lanes/l3-design-marketplace'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l3_page_designer_layout } from '@learning-hub/core/i18n/catalogs/lanes/l3-page-designer-layout'
import { en as en_l34_card_browser_bulk } from '@learning-hub/core/i18n/catalogs/lanes/l34-card-browser-bulk'
import { en as en_l4c_collab } from '@learning-hub/core/i18n/catalogs/lanes/l4c-collab'
import { en as en_l4d_p10_collab } from '@learning-hub/core/i18n/catalogs/lanes/l4d-p10-collab'
import { en as en_l5_security_vault } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_l6c_capture_surfaces } from '@learning-hub/core/i18n/catalogs/lanes/l6c-capture-surfaces'
import { en as en_l6d_reading_studio } from '@learning-hub/core/i18n/catalogs/lanes/l6d-reading-studio'
import { en as en_l6m_multidoc } from '@learning-hub/core/i18n/catalogs/lanes/l6m-multidoc'
import { en as en_l6u_reading_lists } from '@learning-hub/core/i18n/catalogs/lanes/l6u-reading-lists'
import { en as en_l7_forms_export } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'
import { en as en_l8_platform_a11y } from '@learning-hub/core/i18n/catalogs/lanes/l8-platform-a11y'
import { en as en_l8d_platform } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { en as en_l9_courses_social } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import { en as en_l9b_tutor_attendance } from '@learning-hub/core/i18n/catalogs/lanes/l9b-tutor-attendance'
import { en as en_p1_designer_panels } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
import { en as en_remedial_panel } from '@learning-hub/core/i18n/catalogs/lanes/remedial-panel'
import { en as en_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { en as en_s6j_product_areas } from '@learning-hub/core/i18n/catalogs/lanes/s6j-product-areas'
import { en as en_t2_plan_sharing } from '@learning-hub/core/i18n/catalogs/lanes/t2-plan-sharing'
import { en as en_t4_reachability } from '@learning-hub/core/i18n/catalogs/lanes/t4-reachability'
import { en as en_t5_platform_edges } from '@learning-hub/core/i18n/catalogs/lanes/t5-platform-edges'
import { en as en_transport_panel } from '@learning-hub/core/i18n/catalogs/lanes/transport-panel'
import { en as en_vlt_epoch } from '@learning-hub/core/i18n/catalogs/lanes/vlt-epoch'

registerLaneCatalogs({
  'a15-settings-a11y': en_a15_settings_a11y,
  'a16-capture-accessibility': en_a16_capture_accessibility,
  'a16-capture-quick': en_a16_capture_quick,
  'a16-shared-device': en_a16_shared_device,
  'a16-support-surface': en_a16_support_surface,
  'a6f-focus-goal': en_a6f_focus_goal,
  'are-analytics': en_are_analytics,
  'are-board': en_are_board,
  'are-disputes': en_are_disputes,
  'bulk-share-S6-U': en_bulk_share_S6_U,
  'cap-capture-organize': en_cap_capture_organize,
  'foc-week': en_foc_week,
  'interference-page': en_interference_page,
  'l10c-studios': en_l10c_studios,
  'l11b-consistency': en_l11b_consistency,
  'l15-security-settings': en_l15_security_settings,
  'l15b-admin-console': en_l15b_admin_console,
  'l15c-c8-workspace-admin': en_l15c_c8_workspace_admin,
  'l2-pages-collab': en_l2_pages_collab,
  'l2-pages-graph': en_l2_pages_graph,
  'l3-design-marketplace': en_l3_design_marketplace,
  'l3-designer-settings': en_l3_designer_settings,
  'l3-page-designer-layout': en_l3_page_designer_layout,
  'l34-card-browser-bulk': en_l34_card_browser_bulk,
  'l4c-collab': en_l4c_collab,
  'l4d-p10-collab': en_l4d_p10_collab,
  'l5-security-vault': en_l5_security_vault,
  'l6-learning-capture': en_l6_learning_capture,
  'l6c-capture-surfaces': en_l6c_capture_surfaces,
  'l6d-reading-studio': en_l6d_reading_studio,
  'l6m-multidoc': en_l6m_multidoc,
  'l6u-reading-lists': en_l6u_reading_lists,
  'l7-forms-export': en_l7_forms_export,
  'l8-platform-a11y': en_l8_platform_a11y,
  'l8d-platform': en_l8d_platform,
  'l9-courses-social': en_l9_courses_social,
  'l9b-tutor-attendance': en_l9b_tutor_attendance,
  'p1-designer-panels': en_p1_designer_panels,
  'remedial-panel': en_remedial_panel,
  's4-english-leftovers': en_s4_english_leftovers,
  's6j-product-areas': en_s6j_product_areas,
  't2-plan-sharing': en_t2_plan_sharing,
  't4-reachability': en_t4_reachability,
  't5-platform-edges': en_t5_platform_edges,
  'transport-panel': en_transport_panel,
  'vlt-epoch': en_vlt_epoch,
})
