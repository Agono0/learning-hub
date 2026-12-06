/**
 * Static lane catalogs for the motivation surface: the English lanes its manifest
 * (`./motivation-lanes`, `APP_MOTIVATION_LANES`) names, imported here so they are in this
 * surface's own module graph instead of arriving after paint. The imports mirror the manifest's
 * list one for one.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_a18_route_motivation } from '@learning-hub/core/i18n/catalogs/lanes/a18-route-motivation'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { en as en_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { en as en_s4_s50 } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'

registerLaneCatalogs({
  'a18-route-motivation': en_a18_route_motivation,
  'failure-what': en_failure_what,
  'l6-learning-capture': en_l6_learning_capture,
  's4-english-leftovers': en_s4_english_leftovers,
  's4-s50': en_s4_s50,
})
