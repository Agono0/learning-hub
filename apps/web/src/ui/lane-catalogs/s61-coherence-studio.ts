/**
 * Static English catalog for the `s61-coherence-studio` lane, registered before this surface
 * renders. The Arabic half is a separate module (`s61-coherence-studio.ar`) that only the on-demand
 * Arabic catalog reaches, so the first-paint chunk does not carry it.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_s61_coherence_studio } from '@learning-hub/core/i18n/catalogs/lanes/s61-coherence-studio'

registerLaneCatalogs({ 's61-coherence-studio': en_s61_coherence_studio })
