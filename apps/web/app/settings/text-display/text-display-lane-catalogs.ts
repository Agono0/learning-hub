/**
 * Static lane catalogs for the text-display surface: the English lane its
 * manifest (`./text-display-lanes`) names, imported here so it is in this
 * surface's own module graph instead of arriving after paint. Arabic keeps its
 * own path: the `ar` chunk lands after mount and the surface re-resolves
 * against it, exactly as it does for a lane that arrives late.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l23_original_ideas } from '@learning-hub/core/i18n/catalogs/lanes/l23-original-ideas'

registerLaneCatalogs({
  'l23-original-ideas': en_l23_original_ideas,
})
