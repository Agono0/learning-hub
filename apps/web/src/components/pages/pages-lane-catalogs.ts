/**
 * Static lane catalogs for the pages surface: the English lanes its manifest
 * (`./pages-lanes`, `COMPONENT_PAGES_LANES`) names, imported here so they are in this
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
import { en as en_a4_links_mentions } from '@learning-hub/core/i18n/catalogs/lanes/a4-links-mentions'
import { en as en_c3_page_canvas } from '@learning-hub/core/i18n/catalogs/lanes/c3-page-canvas'
import { en as en_l1_editor_databases } from '@learning-hub/core/i18n/catalogs/lanes/l1-editor-databases'
import { en as en_l11_share_reader } from '@learning-hub/core/i18n/catalogs/lanes/l11-share-reader'
import { en as en_l11b_print } from '@learning-hub/core/i18n/catalogs/lanes/l11b-print'
import { en as en_l11b_publish } from '@learning-hub/core/i18n/catalogs/lanes/l11b-publish'
import { en as en_l1c_editor_ui } from '@learning-hub/core/i18n/catalogs/lanes/l1c-editor-ui'
import { en as en_l2_pages_collab } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-collab'
import { en as en_l2_pages_graph } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-graph'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l3p_page_designer_blocks } from '@learning-hub/core/i18n/catalogs/lanes/l3p-page-designer-blocks'
import { en as en_l4c_collab } from '@learning-hub/core/i18n/catalogs/lanes/l4c-collab'
import { en as en_l4d_p10_collab } from '@learning-hub/core/i18n/catalogs/lanes/l4d-p10-collab'
import { en as en_l5_security_vault } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'
import { en as en_a4_external_links } from '@learning-hub/core/i18n/catalogs/lanes/a4-external-links'
import { en as en_a4_heading_anchors } from '@learning-hub/core/i18n/catalogs/lanes/a4-heading-anchors'
import { en as en_a4_link_relations } from '@learning-hub/core/i18n/catalogs/lanes/a4-link-relations'
import { en as en_editor_prefs_S6_C } from '@learning-hub/core/i18n/catalogs/lanes/editor-prefs-S6-C'
import { en as en_history_company_S6_X } from '@learning-hub/core/i18n/catalogs/lanes/history-company-S6-X'
import { en as en_relation_edges_S6_X } from '@learning-hub/core/i18n/catalogs/lanes/relation-edges-S6-X'
import { en as en_relations_S6_X } from '@learning-hub/core/i18n/catalogs/lanes/relations-S6-X'
import { en as en_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { en as en_s6aj_home_links } from '@learning-hub/core/i18n/catalogs/lanes/s6aj-home-links'
import { en as en_p4_page_trash } from '@learning-hub/core/i18n/catalogs/lanes/p4-page-trash'
import { en as en_s6am_surgery_prefs } from '@learning-hub/core/i18n/catalogs/lanes/s6am-surgery-prefs'
import { en as en_s6d_page_shell } from '@learning-hub/core/i18n/catalogs/lanes/s6d-page-shell'
import { en as en_a3_pages_workspace } from '@learning-hub/core/i18n/catalogs/lanes/a3-pages-workspace'
import { en as en_l7_forms_export } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'
import { en as en_m1_state_messages } from '@learning-hub/core/i18n/catalogs/lanes/m1-state-messages'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_p2_page_building } from '@learning-hub/core/i18n/catalogs/lanes/p2-page-building'

import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_p2_page_building } from '@learning-hub/core/i18n/catalogs/lanes/p2-page-building'

registerLaneCatalogs({
  'a3-pages-workspace': en_a3_pages_workspace,
  'a4-external-links': en_a4_external_links,
  'a4-heading-anchors': en_a4_heading_anchors,
  'a4-link-relations': en_a4_link_relations,
  'a4-links-mentions': en_a4_links_mentions,
  'c3-page-canvas': en_c3_page_canvas,
  'editor-prefs-S6-C': en_editor_prefs_S6_C,
  'failure-what': en_failure_what,
  'history-company-S6-X': en_history_company_S6_X,
  'l1-editor-databases': en_l1_editor_databases,
  'l11-share-reader': en_l11_share_reader,
  'l11b-print': en_l11b_print,
  'l11b-publish': en_l11b_publish,
  'l1c-editor-ui': en_l1c_editor_ui,
  'l2-pages-collab': en_l2_pages_collab,
  'l2-pages-graph': en_l2_pages_graph,
  'l3-designer-settings': en_l3_designer_settings,
  'l3p-page-designer-blocks': en_l3p_page_designer_blocks,
  'l6-learning-capture': en_l6_learning_capture,
  'l4c-collab': en_l4c_collab,
  'l4d-p10-collab': en_l4d_p10_collab,
  'l5-security-vault': en_l5_security_vault,
  'l6-learning-capture': en_l6_learning_capture,
  'l7-forms-export': en_l7_forms_export,
  'm1-state-messages': en_m1_state_messages,
  'p2-page-building': en_p2_page_building,
  'relation-edges-S6-X': en_relation_edges_S6_X,
  'relations-S6-X': en_relations_S6_X,
  's4-english-leftovers': en_s4_english_leftovers,
  's6aj-home-links': en_s6aj_home_links,
  'p4-page-trash': en_p4_page_trash,
  's6am-surgery-prefs': en_s6am_surgery_prefs,
  's6d-page-shell': en_s6d_page_shell,
  'p2-page-building': en_p2_page_building,
})
