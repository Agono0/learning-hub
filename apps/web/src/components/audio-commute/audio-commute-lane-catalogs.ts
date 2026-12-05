/**
 * Static lane catalogs for the audio-commute component surface: the English lanes its manifest
 * (`./audio-commute-lanes`, `COMPONENT_AUDIO_COMMUTE_LANES`) names, imported here so they are in
 * this surface's own module graph instead of arriving after paint.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_s4_ar_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-leftovers'
import { en as en_s4_ar_studios } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'

registerLaneCatalogs({
  's4-ar-leftovers': en_s4_ar_leftovers,
  's4-ar-studios': en_s4_ar_studios,
})
