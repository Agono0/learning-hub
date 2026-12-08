/**
 * The `l7-review-flow` lane, registered in this surface's own module graph.
 *
 * `LeitnerBox` names its box group for a screen reader from this lane (`l7.leitner.boxes.aria`), and
 * the box lives here rather than in the review components, so the lane has to be registered where
 * the box is imported or the group is announced as the key.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l7_review_flow } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'

registerLaneCatalogs({ 'l7-review-flow': en_l7_review_flow })
