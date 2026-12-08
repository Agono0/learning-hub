/**
 * Static lane catalogs for the reading surface: the English lanes its manifest
 * (`./reading-lanes`, `READING_LANES`) names, imported here so they are in this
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
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_l6b_reading_panels } from '@learning-hub/core/i18n/catalogs/lanes/l6b-reading-panels'
import { en as en_l6d_reading_studio } from '@learning-hub/core/i18n/catalogs/lanes/l6d-reading-studio'
import { en as en_l6m_multidoc } from '@learning-hub/core/i18n/catalogs/lanes/l6m-multidoc'
import { en as en_l6u_reading_lists } from '@learning-hub/core/i18n/catalogs/lanes/l6u-reading-lists'
import { en as en_l6z_lookup } from '@learning-hub/core/i18n/catalogs/lanes/l6z-lookup'
import { en as en_l6_source_trash } from '@learning-hub/core/i18n/catalogs/lanes/l6-source-trash'
import { en as en_s5_reading_callers } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-callers'
import { en as en_l6_reading_literals } from '@learning-hub/core/i18n/catalogs/lanes/l6-reading-literals'
import { en as en_l6_reading_sq3r } from '@learning-hub/core/i18n/catalogs/lanes/l6-reading-sq3r'
import { en as en_s5_reading_pen } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-pen'
import { en as en_s5_reading_welcome } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-welcome'
import { en as en_l18_review_mode } from '@learning-hub/core/i18n/catalogs/lanes/l18-review-mode'
import { en as en_l18_ocr_text_layer } from '@learning-hub/core/i18n/catalogs/lanes/l18-ocr-text-layer'
import { en as en_s5_rv5a_textsearch } from '@learning-hub/core/i18n/catalogs/lanes/s5-rv5a-textsearch'
import { en as en_s5_rv5x_importer } from '@learning-hub/core/i18n/catalogs/lanes/s5-rv5x-importer'
import { en as en_s5_rv5y_reading } from '@learning-hub/core/i18n/catalogs/lanes/s5-rv5y-reading'
import { en as en_l18_reading_inbox } from '@learning-hub/core/i18n/catalogs/lanes/l18-reading-inbox'
// Two keys of l3-designer-settings (ReadingTypographyPanel), as the generated subset: the whole lane is
// 130 KB, more than the 18 lanes above together (#5124).
import '@/ui/lane-catalogs/subsets/src-components-reading--l3-designer-settings'

// s4.failure.retry, painted by LiteratureNoteBar on this surface: the lane belongs to the s4
// leftovers, and one key of it is not worth the whole lane here.
import '@/ui/lane-catalogs/subsets/src-components-reading--s4-s50'

import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  'l18-ocr-text-layer': en_l18_ocr_text_layer,
  'l18-review-mode': en_l18_review_mode,
  'l6-learning-capture': en_l6_learning_capture,
  'l6-reading-literals': en_l6_reading_literals,
  'l6-source-trash': en_l6_source_trash,
  'l6b-reading-panels': en_l6b_reading_panels,
  'l6d-reading-studio': en_l6d_reading_studio,
  'l6m-multidoc': en_l6m_multidoc,
  'l6u-reading-lists': en_l6u_reading_lists,
  'l6z-lookup': en_l6z_lookup,
  's5-reading-callers': en_s5_reading_callers,
  'l6-reading-sq3r': en_l6_reading_sq3r,
  's5-reading-pen': en_s5_reading_pen,
  's5-reading-welcome': en_s5_reading_welcome,
  's5-rv5a-textsearch': en_s5_rv5a_textsearch,
  's5-rv5x-importer': en_s5_rv5x_importer,
  's5-rv5y-reading': en_s5_rv5y_reading,
  'l18-reading-inbox': en_l18_reading_inbox,
})
