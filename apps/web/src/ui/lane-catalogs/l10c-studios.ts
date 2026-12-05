/**
 * Static English catalog for the `l10c-studios` lane, registered before this surface renders.
 *
 * One lane per module so a component carries the words it paints and no others. The previous
 * single module registered all of the surface's lanes at once, and because component files
 * imported it, any route that imported anything from `@/ui` carried every lane (#2260).
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l10c_studios } from '@learning-hub/core/i18n/catalogs/lanes/l10c-studios'

registerLaneCatalogs({ 'l10c-studios': en_l10c_studios })
