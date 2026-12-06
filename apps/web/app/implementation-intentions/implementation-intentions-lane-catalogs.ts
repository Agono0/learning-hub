/**
 * Static lane catalogs for the implementation-intentions surface: the English lane its manifest
 * (`./implementation-intentions-lanes`, `APP_IMPLEMENTATION_INTENTIONS_LANES`) names, imported here so the page header
 * paints words, not keys, on the server and on the first client render
 * (`registerLaneCatalogs`, packages/core/src/i18n/catalogs/registry.ts).
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l48_practice_studios } from '@learning-hub/core/i18n/catalogs/lanes/l48-practice-studios'

registerLaneCatalogs({
  'l48-practice-studios': en_l48_practice_studios,
})
