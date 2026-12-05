/**
 * The capture lane for `/study-session/timer`, the one route that paints it.
 *
 * `l6-learning-capture` is the largest lane this surface touches and every word on the timer page -
 * title, fields, buttons, the still-open banner - comes from it, so the page cannot defer it and
 * cannot paint without it. Registering it here rather than in `./study-session-lane-catalogs` keeps
 * it off `/study-session`, which never renders one of its keys.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'

registerLaneCatalogs({
  'l6-learning-capture': en_l6_learning_capture,
})
