/**
 * Static English catalog for the `s4-english-leftovers` lane, registered before this surface
 * renders. The Arabic half is a separate module (`s4-english-leftovers.ar`) that only the on-demand
 * Arabic catalog reaches, so the first-paint chunk does not carry it.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

registerLaneCatalogs({ 's4-english-leftovers': en_s4_english_leftovers })
