/**
 * Static lane catalogs for the access component surface: the English lanes its manifest
 * (`./access-lanes`, `COMPONENT_ACCESS_LANES`) names, imported here so they are in this surface's
 * own module graph instead of arriving after paint.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_s6ad_library_copy } from '@learning-hub/core/i18n/catalogs/lanes/s6ad-library-copy'

registerLaneCatalogs({
  's6ad-library-copy': en_s6ad_library_copy,
})
