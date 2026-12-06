/** Registers the lane `public-site-lanes.ts` names, so a public site route paints it instead of the raw key. */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l7_forms_export } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'

registerLaneCatalogs({
  'l7-forms-export': en_l7_forms_export,
})
