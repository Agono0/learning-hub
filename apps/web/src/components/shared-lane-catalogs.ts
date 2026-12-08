/**
 * Static lane catalogs for the shared surface: the English lanes its manifest
 * (`./shared-lanes`, `SHARED_COMPONENT_LANES`) names, imported here so they are in this
 * surface's own module graph instead of arriving after paint.
 *
 * Importing this module puts all ninety-one lanes in the importing route's eager graph. Three
 * components used to import it to paint a handful of strings each, and each of their routes paid
 * for the whole list: /settings/billing, /settings/platform-intake and /billing carried 91, 91
 * and 93 lanes, and 2,086,975 B of eager first-load bytes went with them (#5161). They now import
 * the lanes they paint from `./lane-catalogs/<lane>`, which is the shape to copy: one lane per
 * module, no barrel.
 *
 * The only importer left is `CommandPalette`, which is dynamically imported and reaches no
 * route's eager graph, so it costs nothing today. If you are about to import this module to make
 * one key render as a word, import that key's lane module instead.
 *
 * `registerLaneCatalogs` (`packages/core/src/i18n/catalogs/registry.ts`) merges whatever a graph
 * imports into `CATALOGS.en` before the surface renders, on the server and on the client, and
 * marks each lane loaded, so a later `ensureLanes` for the same lane resolves without fetching a
 * chunk the graph already carries. Arabic keeps its own path: the `ar` chunk lands after mount
 * (`LocaleBootstrap`) and the surface re-resolves against it, exactly as it does for a lane that
 * arrives late.
 *
 * The imports below mirror the manifest's list one for one; a manifest edit that is not matched
 * here leaves that lane's keys showing as keys for whoever imports this module, which is exactly
 * the defect this module exists to remove.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_a11_calibration_panel } from '@learning-hub/core/i18n/catalogs/lanes/a11-calibration-panel'
import { en as en_a16_capture_quick } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-quick'
import { en as en_a16_privacy_lock } from '@learning-hub/core/i18n/catalogs/lanes/a16-privacy-lock'
import { en as en_a16_shared_device } from '@learning-hub/core/i18n/catalogs/lanes/a16-shared-device'
import { en as en_a16_support_surface } from '@learning-hub/core/i18n/catalogs/lanes/a16-support-surface'
import { en as en_a17_shell_mobile } from '@learning-hub/core/i18n/catalogs/lanes/a17-shell-mobile'
import { en as en_a8_vault_keys } from '@learning-hub/core/i18n/catalogs/lanes/a8-vault-keys'
import { en as en_audio_packs_S6_AC } from '@learning-hub/core/i18n/catalogs/lanes/audio-packs-S6-AC'
import { en as en_bil_integrity } from '@learning-hub/core/i18n/catalogs/lanes/bil-integrity'
import { en as en_c1_capture_intake } from '@learning-hub/core/i18n/catalogs/lanes/c1-capture-intake'
import { en as en_c6_platform_server } from '@learning-hub/core/i18n/catalogs/lanes/c6-platform-server'
import { en as en_insights_method } from '@learning-hub/core/i18n/catalogs/lanes/insights-method'
import { en as en_l10b_inbox_insights } from '@learning-hub/core/i18n/catalogs/lanes/l10b-inbox-insights'
import { en as en_l10c_studios } from '@learning-hub/core/i18n/catalogs/lanes/l10c-studios'
import { en as en_l11_access_notice } from '@learning-hub/core/i18n/catalogs/lanes/l11-access-notice'
import { en as en_l11b_deck_history } from '@learning-hub/core/i18n/catalogs/lanes/l11b-deck-history'
import { en as en_l12_device_discovery } from '@learning-hub/core/i18n/catalogs/lanes/l12-device-discovery'
import { en as en_l15_security_settings } from '@learning-hub/core/i18n/catalogs/lanes/l15-security-settings'
import { en as en_l15b_admin_console } from '@learning-hub/core/i18n/catalogs/lanes/l15b-admin-console'
import { en as en_l15c_c8_workspace_admin } from '@learning-hub/core/i18n/catalogs/lanes/l15c-c8-workspace-admin'
import { en as en_l18_terms_glossary } from '@learning-hub/core/i18n/catalogs/lanes/l18-terms-glossary'
import { en as en_l19_vault_shred } from '@learning-hub/core/i18n/catalogs/lanes/l19-vault-shred'
import { en as en_l2_pages_graph } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph'
import { en as en_l20_billing } from '@learning-hub/core/i18n/catalogs/lanes/l20-billing'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l4_sync_collab } from '@learning-hub/core/i18n/catalogs/lanes/l4-sync-collab'
import { en as en_l47_debate_page } from '@learning-hub/core/i18n/catalogs/lanes/l47-debate-page'
import { en as en_l48_practice_studios } from '@learning-hub/core/i18n/catalogs/lanes/l48-practice-studios'
import { en as en_l4c_collab } from '@learning-hub/core/i18n/catalogs/lanes/l4c-collab'
import { en as en_l5_access_overview } from '@learning-hub/core/i18n/catalogs/lanes/l5-access-overview'
import { en as en_l5_security_vault } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'
import { en as en_l5d_invites } from '@learning-hub/core/i18n/catalogs/lanes/l5d-invites'
import { en as en_l5e_principals } from '@learning-hub/core/i18n/catalogs/lanes/l5e-principals'
import { en as en_l5s_billing_settle } from '@learning-hub/core/i18n/catalogs/lanes/l5s-billing-settle'
import { en as en_l5v_billing_tax } from '@learning-hub/core/i18n/catalogs/lanes/l5v-billing-tax'
import { en as en_l5v_vault_erase } from '@learning-hub/core/i18n/catalogs/lanes/l5v-vault-erase'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_l6x_excerpts } from '@learning-hub/core/i18n/catalogs/lanes/l6x-excerpts'
import { en as en_l8d_platform } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { en as en_l9_courses_social } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import { en as en_l9b_tutor_attendance } from '@learning-hub/core/i18n/catalogs/lanes/l9b-tutor-attendance'
import { en as en_l9c_tutor_counter } from '@learning-hub/core/i18n/catalogs/lanes/l9c-tutor-counter'
import { en as en_l9d_tutor_lifecycle } from '@learning-hub/core/i18n/catalogs/lanes/l9d-tutor-lifecycle'
import { en as en_lms_feedback } from '@learning-hub/core/i18n/catalogs/lanes/lms-feedback'
import { en as en_remedial_panel } from '@learning-hub/core/i18n/catalogs/lanes/remedial-panel'
import { en as en_s4_ar_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-leftovers'
import { en as en_s61_coherence_studio } from '@learning-hub/core/i18n/catalogs/lanes/s61-coherence-studio'
import { en as en_s6ad_library_copy } from '@learning-hub/core/i18n/catalogs/lanes/s6ad-library-copy'
import { en as en_t1_schedule_sitting } from '@learning-hub/core/i18n/catalogs/lanes/t1-schedule-sitting'
import { en as en_t7_ambient_resurface } from '@learning-hub/core/i18n/catalogs/lanes/t7-ambient-resurface'
import { en as en_transport_panel } from '@learning-hub/core/i18n/catalogs/lanes/transport-panel'
import { en as en_a15_route_focus } from '@learning-hub/core/i18n/catalogs/lanes/a15-route-focus'
import { en as en_editor_prefs_S6_C } from '@learning-hub/core/i18n/catalogs/lanes/editor-prefs-S6-C'
import { en as en_l10a_arena_economy } from '@learning-hub/core/i18n/catalogs/lanes/l10a-arena-economy'
import { en as en_l11b_print } from '@learning-hub/core/i18n/catalogs/lanes/l11b-print'
import { en as en_l18_terms_glossary_S6_I } from '@learning-hub/core/i18n/catalogs/lanes/l18-terms-glossary-S6-I'
import { en as en_l6_ink_S6_H } from '@learning-hub/core/i18n/catalogs/lanes/l6-ink-S6-H'
import { en as en_onboarding_tips_S6_G } from '@learning-hub/core/i18n/catalogs/lanes/onboarding-tips-S6-G'
import { en as en_s39_settings_states } from '@learning-hub/core/i18n/catalogs/lanes/s39-settings-states'
import { en as en_s4_ar_studios } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { en as en_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { en as en_s4_s50 } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'
import { en as en_s4_system_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-system-leftovers'
import { en as en_s40_billing_copy } from '@learning-hub/core/i18n/catalogs/lanes/s40-billing-copy'
import { en as en_s40_diagnostics_copy } from '@learning-hub/core/i18n/catalogs/lanes/s40-diagnostics-copy'
import { en as en_s60_metrics } from '@learning-hub/core/i18n/catalogs/lanes/s60-metrics'
import { en as en_s6ak_operator_areas } from '@learning-hub/core/i18n/catalogs/lanes/s6ak-operator-areas'
import { en as en_s6e_workspace_rules } from '@learning-hub/core/i18n/catalogs/lanes/s6e-workspace-rules'
import { en as en_s6f_operator_console } from '@learning-hub/core/i18n/catalogs/lanes/s6f-operator-console'
import { en as en_s6j_product_areas } from '@learning-hub/core/i18n/catalogs/lanes/s6j-product-areas'
import { en as en_s6l_billing_snapshot } from '@learning-hub/core/i18n/catalogs/lanes/s6l-billing-snapshot'
import { en as en_wiring_S6_AE } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE'
import { en as en_wgt_home_widgets } from '@learning-hub/core/i18n/catalogs/lanes/wgt-home-widgets'
import { en as en_release_readiness } from '@learning-hub/core/i18n/catalogs/lanes/release-readiness'
import { en as en_reliability_panel } from '@learning-hub/core/i18n/catalogs/lanes/reliability-panel'
import { en as en_t2_plan_sharing } from '@learning-hub/core/i18n/catalogs/lanes/t2-plan-sharing'
import { en as en_tch_teaching } from '@learning-hub/core/i18n/catalogs/lanes/tch-teaching'
import { en as en_vault_archive_S27 } from '@learning-hub/core/i18n/catalogs/lanes/vault-archive-S27'
import { en as en_vault_items } from '@learning-hub/core/i18n/catalogs/lanes/vault-items'
import { en as en_a11_metacognition } from '@learning-hub/core/i18n/catalogs/lanes/a11-metacognition'
import { en as en_a11_weakness_history } from '@learning-hub/core/i18n/catalogs/lanes/a11-weakness-history'
import { en as en_cmd_palette } from '@learning-hub/core/i18n/catalogs/lanes/cmd-palette'
import { en as en_cognitive_prefs_S6_U } from '@learning-hub/core/i18n/catalogs/lanes/cognitive-prefs-S6-U'
import { en as en_l14_first_run } from '@learning-hub/core/i18n/catalogs/lanes/l14-first-run'
import { en as en_l5_owner_auth } from '@learning-hub/core/i18n/catalogs/lanes/l5-owner-auth'
import { en as en_l5c_permissions_audit } from '@learning-hub/core/i18n/catalogs/lanes/l5c-permissions-audit'
import { en as en_m1_state_messages } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages'

import { en as en_s6an_placement } from '@learning-hub/core/i18n/catalogs/lanes/s6an-placement'
import { en as en_audio_packs_s6_ac } from '@learning-hub/core/i18n/catalogs/lanes/audio-packs-S6-AC'
import { en as en_pln_page } from '@learning-hub/core/i18n/catalogs/lanes/pln-page'
import { en as en_a11_weakness_radar } from '@learning-hub/core/i18n/catalogs/lanes/a11-weakness-radar'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_a6_ambient_blocklist } from '@learning-hub/core/i18n/catalogs/lanes/a6-ambient-blocklist'

// The billing documents lane, as the generated subset: BillingScreen paints its words from this
// surface, and the whole lane belongs to the billing surface's own catalogs file.
import '@/ui/lane-catalogs/subsets/src-components--bil-documents'
// The connection pill's five messages, as the generated subset: ReachabilityBanner paints them
// through literal calls now, and no other surface paints a t4-reachability key (#5502).
import '@/ui/lane-catalogs/subsets/src-components--t4-reachability'
import { en as en_are_disputes } from '@learning-hub/core/i18n/catalogs/lanes/are-disputes'
import { en as en_foc_end } from '@learning-hub/core/i18n/catalogs/lanes/foc-end'
import { en as en_foc_phone } from '@learning-hub/core/i18n/catalogs/lanes/foc-phone'
import { en as en_l11b_calendar_feed } from '@learning-hub/core/i18n/catalogs/lanes/l11b-calendar-feed'
import { en as en_l11b_weekly_pattern } from '@learning-hub/core/i18n/catalogs/lanes/l11b-weekly-pattern'
import { en as en_l7_review_flow } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'
import { en as en_settings_updates } from '@learning-hub/core/i18n/catalogs/lanes/settings-updates'

registerLaneCatalogs({
  'a11-calibration-panel': en_a11_calibration_panel,
  'a11-metacognition': en_a11_metacognition,
  'a11-weakness-history': en_a11_weakness_history,
  'a15-route-focus': en_a15_route_focus,
  'a16-capture-quick': en_a16_capture_quick,
  'a16-privacy-lock': en_a16_privacy_lock,
  'a16-shared-device': en_a16_shared_device,
  'a16-support-surface': en_a16_support_surface,
  'a17-shell-mobile': en_a17_shell_mobile,
  'audio-packs-S6-AC': en_audio_packs_s6_ac,
  'bil-integrity': en_bil_integrity,
  's6ad-library-copy': en_s6ad_library_copy,
  's61-coherence-studio': en_s61_coherence_studio,
  'a8-vault-keys': en_a8_vault_keys,
  'c1-capture-intake': en_c1_capture_intake,
  'c6-platform-server': en_c6_platform_server,
  'cmd-palette': en_cmd_palette,
  'cognitive-prefs-S6-U': en_cognitive_prefs_S6_U,
  'editor-prefs-S6-C': en_editor_prefs_S6_C,
  'failure-what': en_failure_what,
  'insights-method': en_insights_method,
  'l10a-arena-economy': en_l10a_arena_economy,
  'l10b-inbox-insights': en_l10b_inbox_insights,
  'l10c-studios': en_l10c_studios,
  'l11-access-notice': en_l11_access_notice,
  'l11b-deck-history': en_l11b_deck_history,
  'l11b-print': en_l11b_print,
  'l12-device-discovery': en_l12_device_discovery,
  'l14-first-run': en_l14_first_run,
  'l15-security-settings': en_l15_security_settings,
  'l15b-admin-console': en_l15b_admin_console,
  'l15c-c8-workspace-admin': en_l15c_c8_workspace_admin,
  'l18-terms-glossary': en_l18_terms_glossary,
  'l18-terms-glossary-S6-I': en_l18_terms_glossary_S6_I,
  'l19-vault-shred': en_l19_vault_shred,
  'l2-pages-graph': en_l2_pages_graph,
  'l20-billing': en_l20_billing,
  'l3-designer-settings': en_l3_designer_settings,
  'l4-sync-collab': en_l4_sync_collab,
  'l47-debate-page': en_l47_debate_page,
  'l48-practice-studios': en_l48_practice_studios,
  'l4c-collab': en_l4c_collab,
  'l5-access-overview': en_l5_access_overview,
  'l5-owner-auth': en_l5_owner_auth,
  'l5-security-vault': en_l5_security_vault,
  'l5c-permissions-audit': en_l5c_permissions_audit,
  'l5d-invites': en_l5d_invites,
  'l5e-principals': en_l5e_principals,
  'l5s-billing-settle': en_l5s_billing_settle,
  'l5v-billing-tax': en_l5v_billing_tax,
  'l5v-vault-erase': en_l5v_vault_erase,
  'l6-ink-S6-H': en_l6_ink_S6_H,
  'l6-learning-capture': en_l6_learning_capture,
  'l6x-excerpts': en_l6x_excerpts,
  'l8d-platform': en_l8d_platform,
  'l9-courses-social': en_l9_courses_social,
  'l9b-tutor-attendance': en_l9b_tutor_attendance,
  'l9c-tutor-counter': en_l9c_tutor_counter,
  'l9d-tutor-lifecycle': en_l9d_tutor_lifecycle,
  'lms-feedback': en_lms_feedback,
  'remedial-panel': en_remedial_panel,
  's4-ar-leftovers': en_s4_ar_leftovers,
  't1-schedule-sitting': en_t1_schedule_sitting,
  't7-ambient-resurface': en_t7_ambient_resurface,
  'transport-panel': en_transport_panel,
  'm1-state-messages': en_m1_state_messages,
  'onboarding-tips-S6-G': en_onboarding_tips_S6_G,
  'pln-page': en_pln_page,
  'release-readiness': en_release_readiness,
  'reliability-panel': en_reliability_panel,
  's39-settings-states': en_s39_settings_states,
  's4-ar-studios': en_s4_ar_studios,
  's4-english-leftovers': en_s4_english_leftovers,
  's4-s50': en_s4_s50,
  's4-system-leftovers': en_s4_system_leftovers,
  's40-billing-copy': en_s40_billing_copy,
  's40-diagnostics-copy': en_s40_diagnostics_copy,
  's60-metrics': en_s60_metrics,
  's6ak-operator-areas': en_s6ak_operator_areas,
  's6an-placement': en_s6an_placement,
  's6e-workspace-rules': en_s6e_workspace_rules,
  's6f-operator-console': en_s6f_operator_console,
  's6j-product-areas': en_s6j_product_areas,
  's6l-billing-snapshot': en_s6l_billing_snapshot,
  'wiring-S6-AE': en_wiring_S6_AE,
  'tch-teaching': en_tch_teaching,
  'vault-archive-S27': en_vault_archive_S27,
  'vault-items': en_vault_items,
  'wgt-home-widgets': en_wgt_home_widgets,
  'a11-weakness-radar': en_a11_weakness_radar,
  't2-plan-sharing': en_t2_plan_sharing,
  'a6-ambient-blocklist': en_a6_ambient_blocklist,
  'are-disputes': en_are_disputes,
  'foc-end': en_foc_end,
  'foc-phone': en_foc_phone,
  'l11b-calendar-feed': en_l11b_calendar_feed,
  'l11b-weekly-pattern': en_l11b_weekly_pattern,
  'l7-review-flow': en_l7_review_flow,
  'settings-updates': en_settings_updates,
})
