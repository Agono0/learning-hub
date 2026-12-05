/**
 * Static lane catalogs for the study-session surface: the review-flow lane its manifest
 * (`./study-session-lanes`, `APP_STUDY_SESSION_LANES`) names and `/study-session` paints.
 *
 * The surface splits its registrations by route, because the two lanes differ by an order of
 * magnitude: `l6-learning-capture` is 58 KB of words and only `/study-session/timer` renders any of
 * it, so it registers in `./study-session-timer-lane-catalogs` and the session list does not pay
 * for it. This module carries `l7-review-flow`, which is what `/study-session` paints on first
 * paint.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l7_review_flow } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'

registerLaneCatalogs({
  'l7-review-flow': en_l7_review_flow,
})
