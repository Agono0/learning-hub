/**
 * Static lane catalogs for the online components surface: the English lanes its manifest
 * (`./online-lanes`, `COMPONENT_ONLINE_LANES`) names, imported here so they are in the module
 * graph of the file that paints them instead of arriving after paint. The imports mirror the
 * manifest's list one for one.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_online_hub } from '@learning-hub/core/i18n/catalogs/lanes/online-hub'

registerLaneCatalogs({
  'online-hub': en_online_hub,
})
