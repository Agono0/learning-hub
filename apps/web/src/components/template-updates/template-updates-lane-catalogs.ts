/**
 * Static lane catalogs for the template-updates surface: the English lanes its manifest
 * (`./template-updates-lanes`) names, imported here so they are in this surface's own module graph
 * instead of arriving after paint. Every file under this surface that renders catalog words imports
 * this module, so the lane is merged into `CATALOGS.en` before the surface renders.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l11_template_builder } from '@learning-hub/core/i18n/catalogs/lanes/l11-template-builder'

registerLaneCatalogs({
  'l11-template-builder': en_l11_template_builder,
})
