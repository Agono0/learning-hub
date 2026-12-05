/**
 * Static lane catalogs for the study-session route surface: the English lanes its manifest
 * (`./study-session-lanes`, `APP_STUDY_SESSION_LANES`) names, imported here so they are in this
 * surface's own module graph instead of arriving after paint.
 *
 * The timer page renders catalog words on first paint, so it registers the lanes itself rather than
 * leaving the shell to carry them.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_l7_review_flow } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'

registerLaneCatalogs({
  'l6-learning-capture': en_l6_learning_capture,
  'l7-review-flow': en_l7_review_flow,
})
