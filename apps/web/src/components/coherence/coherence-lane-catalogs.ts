/**
 * Static lane catalogs for the coherence studio component surface: the English lanes its manifest
 * (`./coherence-lanes`, `COMPONENT_COHERENCE_LANES`) names, imported here so they are in this
 * surface's own module graph instead of arriving after paint.
 *
 * The studio renders catalog words on the review and physiology routes, so it registers the lane
 * itself rather than leaving those routes to carry it: the cost lands on the routes that mount the
 * studio, which is where the words are painted.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_s61_coherence_studio } from '@learning-hub/core/i18n/catalogs/lanes/s61-coherence-studio'

registerLaneCatalogs({
  's61-coherence-studio': en_s61_coherence_studio,
})
