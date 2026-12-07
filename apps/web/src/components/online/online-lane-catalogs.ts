/**
 * Static lane catalogs for the online components surface: the English lanes its manifest
 * (`./online-lanes`, `COMPONENT_ONLINE_LANES`) names, imported here so they are in the module
 * graph of the file that paints them instead of arriving after paint. The imports mirror the
 * manifest's list one for one.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as en_online_hub } from '@learning-hub/core/i18n/catalogs/lanes/online-hub'
import { en as en_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

registerLaneCatalogs({
  'failure-what': en_failure_what,
  'online-hub': en_online_hub,
  's4-english-leftovers': en_s4_english_leftovers,
})
